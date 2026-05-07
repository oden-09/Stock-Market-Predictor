import { Router } from "express";
import type { IRouter } from "express";
import { getHistory, getQuote, toJKSymbol, IDX_POPULAR } from "../lib/stockService";
import { logger } from "../lib/logger";

const router: IRouter = Router();

router.get("/market/overview", async (req, res): Promise<void> => {
  try {
    const [ihsgQuote, lq45Quote] = await Promise.all([
      getQuote("^JKSE"),
      getQuote("^JKLQ45"),
    ]);

    const sectors = [
      { name: "Finance", symbols: ["BBCA", "BBRI", "BMRI", "BBNI"] },
      { name: "Consumer", symbols: ["UNVR", "ICBP", "MYOR", "INDF"] },
      { name: "Technology", symbols: ["GOTO", "BUKA", "EMTK"] },
      { name: "Energy", symbols: ["PGAS", "MEDC", "ELSA"] },
      { name: "Infrastructure", symbols: ["TLKM", "ISAT", "EXCL"] },
      { name: "Property", symbols: ["BSDE", "SMRA", "CTRA"] },
      { name: "Healthcare", symbols: ["KLBF", "SIDO", "MERK"] },
      { name: "Mining", symbols: ["ADRO", "INCO", "PTBA"] },
    ];

    const sectorData = await Promise.all(
      sectors.map(async (sector) => {
        try {
          const quotes = await Promise.all(
            sector.symbols.map((s) => getQuote(s))
          );
          const valid = quotes.filter(Boolean);
          const avgChange = valid.length
            ? valid.reduce((sum, q) => sum + (q?.regularMarketChangePercent ?? 0), 0) / valid.length
            : 0;
          return {
            name: sector.name,
            change: avgChange * 100,
            changePercent: avgChange,
          };
        } catch {
          return { name: sector.name, change: 0, changePercent: 0 };
        }
      })
    );

    res.json({
      ihsg: {
        name: "IHSG",
        value: ihsgQuote?.regularMarketPrice ?? 0,
        change: ihsgQuote?.regularMarketChange ?? 0,
        changePercent: ihsgQuote?.regularMarketChangePercent ?? 0,
        volume: ihsgQuote?.regularMarketVolume ?? null,
      },
      lq45: {
        name: "LQ45",
        value: lq45Quote?.regularMarketPrice ?? 0,
        change: lq45Quote?.regularMarketChange ?? 0,
        changePercent: lq45Quote?.regularMarketChangePercent ?? 0,
        volume: lq45Quote?.regularMarketVolume ?? null,
      },
      sectors: sectorData,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch market overview");
    res.status(500).json({ error: "Failed to fetch market overview" });
  }
});

router.get("/market/movers", async (req, res): Promise<void> => {
  try {
    const symbols = IDX_POPULAR.map((s) => s.symbol);
    const quotes = await Promise.all(symbols.map((s) => getQuote(s)));

    const movers = quotes
      .map((q, i) => ({
        symbol: symbols[i],
        name: IDX_POPULAR[i].name,
        price: q?.regularMarketPrice ?? 0,
        change: q?.regularMarketChange ?? 0,
        changePercent: q?.regularMarketChangePercent ?? 0,
        volume: q?.regularMarketVolume ?? 0,
      }))
      .filter((m) => m.price > 0);

    const sorted = [...movers].sort((a, b) => b.changePercent - a.changePercent);
    const gainers = sorted.filter((m) => m.changePercent >= 0).slice(0, 5);
    const losers = [...movers]
      .sort((a, b) => a.changePercent - b.changePercent)
      .filter((m) => m.changePercent < 0)
      .slice(0, 5);

    res.json({ gainers, losers });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch market movers");
    res.status(500).json({ error: "Failed to fetch market movers" });
  }
});

export default router;
