import { Router } from "express";
import type { IRouter } from "express";
import { getHistory, getQuote, searchStocks, toJKSymbol } from "../lib/stockService";
import { computeIndicators, computePrediction } from "../lib/indicators";

const router: IRouter = Router();

router.get("/stocks/search", async (req, res): Promise<void> => {
  const { q } = req.query;
  if (!q || typeof q !== "string") {
    res.status(400).json({ error: "Query param 'q' is required" });
    return;
  }
  try {
    const results = await searchStocks(q);
    const mapped = results.map((r: any) => ({
      symbol: r.symbol?.replace(".JK", "") ?? r.symbol ?? "",
      name: r.shortname ?? r.longname ?? r.symbol ?? "",
      exchange: r.exchange ?? "JKT",
      type: r.quoteType ?? "EQUITY",
    }));
    res.json(mapped);
  } catch (err) {
    req.log.error({ err }, "Failed to search stocks");
    res.status(500).json({ error: "Search failed" });
  }
});

router.get("/stocks/:symbol/quote", async (req, res): Promise<void> => {
  const rawSymbol = Array.isArray(req.params.symbol) ? req.params.symbol[0] : req.params.symbol;
  try {
    const quote = await getQuote(rawSymbol);
    if (!quote) {
      res.status(404).json({ error: "Stock not found" });
      return;
    }
    res.json({
      symbol: rawSymbol.toUpperCase(),
      name: quote.longName ?? quote.shortName ?? rawSymbol,
      price: quote.regularMarketPrice ?? 0,
      change: quote.regularMarketChange ?? 0,
      changePercent: quote.regularMarketChangePercent ?? 0,
      open: quote.regularMarketOpen ?? 0,
      high: quote.regularMarketDayHigh ?? 0,
      low: quote.regularMarketDayLow ?? 0,
      volume: quote.regularMarketVolume ?? 0,
      marketCap: quote.marketCap ?? null,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch stock quote");
    res.status(500).json({ error: "Failed to fetch quote" });
  }
});

router.get("/stocks/:symbol/indicators", async (req, res): Promise<void> => {
  const rawSymbol = Array.isArray(req.params.symbol) ? req.params.symbol[0] : req.params.symbol;
  const period = (req.query.period as string) ?? "6mo";
  try {
    const history = await getHistory(rawSymbol, period);
    if (!history || !history.quotes || history.quotes.length < 30) {
      res.status(404).json({ error: "Insufficient data" });
      return;
    }

    const candles = history.quotes
      .filter((q) => q.open != null && q.close != null)
      .map((q) => ({
        date: new Date(q.date).toISOString().split("T")[0],
        open: q.open ?? 0,
        high: q.high ?? 0,
        low: q.low ?? 0,
        close: q.close ?? 0,
        volume: q.volume ?? 0,
      }));

    const indicators = computeIndicators(candles);
    res.json({ symbol: rawSymbol.toUpperCase(), ...indicators });
  } catch (err) {
    req.log.error({ err }, "Failed to compute indicators");
    res.status(500).json({ error: "Failed to compute indicators" });
  }
});

router.get("/stocks/:symbol/predict", async (req, res): Promise<void> => {
  const rawSymbol = Array.isArray(req.params.symbol) ? req.params.symbol[0] : req.params.symbol;
  try {
    const [quote, history] = await Promise.all([
      getQuote(rawSymbol),
      getHistory(rawSymbol, "6mo"),
    ]);

    if (!history || !history.quotes || history.quotes.length < 30) {
      res.status(404).json({ error: "Insufficient data for prediction" });
      return;
    }

    const candles = history.quotes
      .filter((q) => q.close != null)
      .map((q) => ({
        date: new Date(q.date).toISOString().split("T")[0],
        open: q.open ?? 0,
        high: q.high ?? 0,
        low: q.low ?? 0,
        close: q.close ?? 0,
        volume: q.volume ?? 0,
      }));

    const indicators = computeIndicators(candles);
    const lastClose = quote?.regularMarketPrice ?? candles[candles.length - 1]?.close ?? 0;
    const prediction = computePrediction(rawSymbol.toUpperCase(), indicators.signals, lastClose);
    res.json(prediction);
  } catch (err) {
    req.log.error({ err }, "Failed to compute prediction");
    res.status(500).json({ error: "Failed to compute prediction" });
  }
});

router.get("/stocks/:symbol", async (req, res): Promise<void> => {
  const rawSymbol = Array.isArray(req.params.symbol) ? req.params.symbol[0] : req.params.symbol;
  const period = (req.query.period as string) ?? "6mo";
  try {
    const [quote, history] = await Promise.all([
      getQuote(rawSymbol),
      getHistory(rawSymbol, period),
    ]);

    if (!quote || !history) {
      res.status(404).json({ error: "Stock not found" });
      return;
    }

    const candles = (history.quotes ?? [])
      .filter((q) => q.open != null && q.close != null)
      .map((q) => ({
        date: new Date(q.date).toISOString().split("T")[0],
        open: q.open ?? 0,
        high: q.high ?? 0,
        low: q.low ?? 0,
        close: q.close ?? 0,
        volume: q.volume ?? 0,
      }));

    res.json({
      symbol: rawSymbol.toUpperCase(),
      name: quote.longName ?? quote.shortName ?? rawSymbol,
      currency: quote.currency ?? "IDR",
      candles,
      currentPrice: quote.regularMarketPrice ?? 0,
      change: quote.regularMarketChange ?? 0,
      changePercent: quote.regularMarketChangePercent ?? 0,
      marketCap: quote.marketCap ?? null,
      peRatio: quote.trailingPE ?? null,
      dividendYield: quote.dividendYield ?? null,
      week52High: quote.fiftyTwoWeekHigh ?? null,
      week52Low: quote.fiftyTwoWeekLow ?? null,
      avgVolume: quote.averageDailyVolume10Day ?? null,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch stock");
    res.status(500).json({ error: "Failed to fetch stock data" });
  }
});

export default router;
