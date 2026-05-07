import { Router } from "express";
import type { IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import { AnalyzeStockBody } from "@workspace/api-zod";
import { getQuote, getHistory } from "../lib/stockService";
import { computeIndicators, computePrediction } from "../lib/indicators";

const router: IRouter = Router();

router.post("/ai/analyze", async (req, res): Promise<void> => {
  const parsed = AnalyzeStockBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { symbol } = parsed.data;

  const [quote, history] = await Promise.all([
    getQuote(symbol).catch(() => null),
    getHistory(symbol, "6mo").catch(() => null),
  ]);

  let indicatorSummary = "";
  let predictionSummary = "";

  if (history?.quotes && history.quotes.length >= 30) {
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
    const prediction = computePrediction(symbol.toUpperCase(), indicators.signals, lastClose);

    indicatorSummary = indicators.signals
      .map((s) => `${s.indicator}: ${s.signal} (${s.strength}) — ${s.description}`)
      .join("\n");
    predictionSummary = `Overall: ${prediction.overallSignal}, Target: ${prediction.targetPrice}, Stop-Loss: ${prediction.stopLoss}`;
  }

  const stockInfo = quote
    ? `Price: ${quote.regularMarketPrice} IDR, Change: ${quote.regularMarketChangePercent?.toFixed(2)}%, Market Cap: ${quote.marketCap ? (quote.marketCap / 1e12).toFixed(2) + "T IDR" : "N/A"}, P/E: ${quote.trailingPE?.toFixed(1) ?? "N/A"}`
    : "Quote unavailable";

  const prompt = `You are an expert Indonesian stock market analyst. Analyze ${symbol.toUpperCase()} stock listed on IDX (Indonesia Stock Exchange).

Stock data:
${stockInfo}

Technical indicators:
${indicatorSummary || "No indicator data available"}

Technical prediction summary:
${predictionSummary || "No prediction data available"}

Provide a comprehensive analysis in JSON format with these exact fields:
{
  "recommendation": "STRONG_BUY|BUY|HOLD|SELL|STRONG_SELL",
  "analysis": "3-4 sentence comprehensive analysis of the stock",
  "keyPoints": ["array", "of", "3-5", "key", "positive", "points"],
  "risks": ["array", "of", "3-5", "key", "risks"],
  "targetPrice": <number in IDR>,
  "stopLoss": <number in IDR>,
  "timeHorizon": "short-term (1-4 weeks)|medium-term (1-3 months)|long-term (3-12 months)"
}

Return ONLY valid JSON, no markdown, no explanation.`;

  const completion = await openai.chat.completions.create({
    model: "gpt-5-mini",
    max_completion_tokens: 1024,
    messages: [{ role: "user", content: prompt }],
  });

  const content = completion.choices[0]?.message?.content ?? "{}";
  let parsed2: any = {};
  try {
    parsed2 = JSON.parse(content);
  } catch {
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try { parsed2 = JSON.parse(jsonMatch[0]); } catch { /* ignore */ }
    }
  }

  const currentPrice = quote?.regularMarketPrice ?? 0;
  res.json({
    symbol: symbol.toUpperCase(),
    recommendation: parsed2.recommendation ?? "HOLD",
    analysis: parsed2.analysis ?? "Analysis unavailable.",
    keyPoints: Array.isArray(parsed2.keyPoints) ? parsed2.keyPoints : [],
    risks: Array.isArray(parsed2.risks) ? parsed2.risks : [],
    targetPrice: parsed2.targetPrice ?? Math.round(currentPrice * 1.05),
    stopLoss: parsed2.stopLoss ?? Math.round(currentPrice * 0.95),
    timeHorizon: parsed2.timeHorizon ?? "medium-term (1-3 months)",
  });
});

export default router;
