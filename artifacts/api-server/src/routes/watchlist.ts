import { Router } from "express";
import type { IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, watchlistTable } from "@workspace/db";
import { AddToWatchlistBody, RemoveFromWatchlistParams } from "@workspace/api-zod";
import { getQuote } from "../lib/stockService";

const router: IRouter = Router();

router.get("/watchlist", async (_req, res): Promise<void> => {
  const items = await db.select().from(watchlistTable).orderBy(watchlistTable.addedAt);
  const enriched = await Promise.all(
    items.map(async (item) => {
      const quote = await getQuote(item.symbol).catch(() => null);
      return {
        id: item.id,
        symbol: item.symbol,
        name: item.name,
        price: quote?.regularMarketPrice ?? null,
        change: quote?.regularMarketChange ?? null,
        changePercent: quote?.regularMarketChangePercent ?? null,
        addedAt: item.addedAt.toISOString(),
      };
    })
  );
  res.json(enriched);
});

router.post("/watchlist", async (req, res): Promise<void> => {
  const parsed = AddToWatchlistBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  try {
    const [item] = await db
      .insert(watchlistTable)
      .values({ symbol: parsed.data.symbol.toUpperCase(), name: parsed.data.name })
      .returning();
    res.status(201).json({
      id: item.id,
      symbol: item.symbol,
      name: item.name,
      price: null,
      change: null,
      changePercent: null,
      addedAt: item.addedAt.toISOString(),
    });
  } catch {
    res.status(400).json({ error: "Stock already in watchlist" });
  }
});

router.delete("/watchlist/:symbol", async (req, res): Promise<void> => {
  const rawSymbol = Array.isArray(req.params.symbol) ? req.params.symbol[0] : req.params.symbol;
  const [item] = await db
    .delete(watchlistTable)
    .where(eq(watchlistTable.symbol, rawSymbol.toUpperCase()))
    .returning();
  if (!item) {
    res.status(404).json({ error: "Stock not in watchlist" });
    return;
  }
  res.sendStatus(204);
});

export default router;
