import { Router } from "express";
import type { IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import { AnalyzeStockBody } from "@workspace/api-zod";
import { z } from "zod";
import { getQuote, getHistory } from "../lib/stockService";
import { computeIndicators, computePrediction } from "../lib/indicators";
import { db, holdingsTable } from "@workspace/db";

const router: IRouter = Router();

// ─── Stock Analysis ────────────────────────────────────────────────────────────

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
    model: "gpt-4o-mini",
    max_tokens: 1024,
    messages: [{ role: "user", content: prompt }],
  });

  const content = completion.choices[0]?.message?.content ?? "{}";
  let result: any = {};
  try {
    result = JSON.parse(content);
  } catch {
    const m = content.match(/\{[\s\S]*\}/);
    if (m) { try { result = JSON.parse(m[0]); } catch { /* ignore */ } }
  }

  const currentPrice = quote?.regularMarketPrice ?? 0;
  res.json({
    symbol: symbol.toUpperCase(),
    recommendation: result.recommendation ?? "HOLD",
    analysis: result.analysis ?? "Analysis unavailable.",
    keyPoints: Array.isArray(result.keyPoints) ? result.keyPoints : [],
    risks: Array.isArray(result.risks) ? result.risks : [],
    targetPrice: result.targetPrice ?? Math.round(currentPrice * 1.05),
    stopLoss: result.stopLoss ?? Math.round(currentPrice * 0.95),
    timeHorizon: result.timeHorizon ?? "medium-term (1-3 months)",
  });
});

// ─── Portfolio Feedback ────────────────────────────────────────────────────────

const PortfolioFeedbackBodySchema = z.object({
  includeMarketContext: z.boolean().optional(),
});

router.post("/ai/portfolio-feedback", async (req, res): Promise<void> => {
  PortfolioFeedbackBodySchema.safeParse(req.body);

  const holdings = await db.select().from(holdingsTable);

  if (holdings.length === 0) {
    res.json({
      overallGrade: "N/A",
      summary: "Your portfolio is empty. Add some holdings to receive feedback.",
      strengths: [],
      weaknesses: ["No positions tracked yet"],
      actionItems: [{ priority: "HIGH", action: "Add your first stock holding", rationale: "You need at least one position to receive portfolio coaching.", symbol: null }],
      riskAssessment: "No portfolio to assess.",
      diversificationAdvice: "Start by building a diversified portfolio across at least 3-5 different sectors.",
      generatedAt: new Date().toISOString(),
    });
    return;
  }

  // Enrich with live quotes
  const enriched = await Promise.all(
    holdings.map(async (h) => {
      const quote = await getQuote(h.symbol).catch(() => null);
      const avgBuyPrice = parseFloat(h.avgBuyPrice);
      const currentPrice = quote?.regularMarketPrice ?? null;
      const costBasis = avgBuyPrice * h.lots * 100;
      const currentValue = currentPrice ? currentPrice * h.lots * 100 : null;
      const pnlPct = currentValue ? ((currentValue - costBasis) / costBasis) * 100 : null;
      return {
        symbol: h.symbol,
        name: h.name,
        lots: h.lots,
        avgBuyPrice,
        currentPrice,
        costBasis,
        currentValue,
        pnlPct,
        sector: quote?.sector ?? "Unknown",
        peRatio: quote?.trailingPE ?? null,
      };
    })
  );

  const totalCost = enriched.reduce((s, h) => s + h.costBasis, 0);
  const totalValue = enriched.reduce((s, h) => s + (h.currentValue ?? h.costBasis), 0);
  const totalPnlPct = totalCost > 0 ? ((totalValue - totalCost) / totalCost) * 100 : 0;

  const holdingsSummary = enriched
    .map((h) => `${h.symbol} (${h.name}): ${h.lots} lots @ Rp${h.avgBuyPrice.toLocaleString()} avg, current Rp${h.currentPrice?.toLocaleString() ?? "N/A"}, P&L: ${h.pnlPct != null ? h.pnlPct.toFixed(2) + "%" : "N/A"}, Weight: ${totalCost > 0 ? ((h.costBasis / totalCost) * 100).toFixed(1) : "?"}%`)
    .join("\n");

  const prompt = `You are an expert Indonesian stock market coach and portfolio advisor. Analyze this investor's IDX portfolio and provide detailed, actionable feedback.

PORTFOLIO SUMMARY:
Total positions: ${holdings.length}
Total invested: Rp${totalCost.toLocaleString()}
Current value: Rp${totalValue.toLocaleString()}
Overall P&L: ${totalPnlPct.toFixed(2)}%

HOLDINGS DETAIL:
${holdingsSummary}

Analyze this portfolio and return a JSON object with exactly these fields:
{
  "overallGrade": "A+|A|A-|B+|B|B-|C+|C|C-|D|F",
  "summary": "2-3 sentence overall portfolio assessment",
  "strengths": ["3-4 specific strengths of this portfolio"],
  "weaknesses": ["3-4 specific weaknesses or concerns"],
  "actionItems": [
    {
      "priority": "HIGH|MEDIUM|LOW",
      "action": "specific actionable recommendation",
      "rationale": "why this action is recommended",
      "symbol": "BBCA or null if not stock-specific"
    }
  ],
  "riskAssessment": "2-sentence risk assessment including concentration risk, sector exposure, and volatility",
  "diversificationAdvice": "2-sentence specific advice on improving diversification"
}

Provide 3-5 actionItems ordered by priority. Be specific to the actual holdings shown.
Return ONLY valid JSON, no markdown.`;

  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    max_tokens: 1500,
    messages: [{ role: "user", content: prompt }],
  });

  const content = completion.choices[0]?.message?.content ?? "{}";
  let result: any = {};
  try {
    result = JSON.parse(content);
  } catch {
    const m = content.match(/\{[\s\S]*\}/);
    if (m) { try { result = JSON.parse(m[0]); } catch { /* ignore */ } }
  }

  res.json({
    overallGrade: result.overallGrade ?? "B",
    summary: result.summary ?? "Analysis unavailable.",
    strengths: Array.isArray(result.strengths) ? result.strengths : [],
    weaknesses: Array.isArray(result.weaknesses) ? result.weaknesses : [],
    actionItems: Array.isArray(result.actionItems) ? result.actionItems : [],
    riskAssessment: result.riskAssessment ?? "",
    diversificationAdvice: result.diversificationAdvice ?? "",
    generatedAt: new Date().toISOString(),
  });
});

// ─── Market Prediction ─────────────────────────────────────────────────────────

const MarketPredictionBodySchema = z.object({
  horizon: z.enum(["1w", "1m", "3m"]).default("1m"),
});

router.post("/ai/market-prediction", async (req, res): Promise<void> => {
  const parsed = MarketPredictionBodySchema.safeParse(req.body);
  const horizon = parsed.success ? parsed.data.horizon : "1m";
  const horizonLabel = horizon === "1w" ? "1 week" : horizon === "1m" ? "1 month" : "3 months";

  // Fetch live IHSG and sector data for context
  const [ihsg, lq45] = await Promise.all([
    getQuote("^JKSE").catch(() => null),
    getQuote("^JKLQ45").catch(() => null),
  ]);

  const marketContext = ihsg
    ? `IHSG: ${ihsg.regularMarketPrice?.toLocaleString()} (${ihsg.regularMarketChangePercent?.toFixed(2)}% today, 52W range: ${ihsg.fiftyTwoWeekLow?.toLocaleString()}–${ihsg.fiftyTwoWeekHigh?.toLocaleString()})`
    : "IHSG data unavailable";

  const lq45Context = lq45
    ? `LQ45: ${lq45.regularMarketPrice?.toLocaleString()} (${lq45.regularMarketChangePercent?.toFixed(2)}% today)`
    : "";

  const prompt = `You are a senior Indonesian equity strategist. Provide a data-driven market prediction for IDX (Indonesia Stock Exchange) for the next ${horizonLabel}.

Current market data:
${marketContext}
${lq45Context}
Today: ${new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}

Analyze the macroeconomic environment, Bank Indonesia policy, USD/IDR trends, commodity prices (CPO, coal, nickel), and regional market context to generate a prediction.

Return a JSON object with exactly these fields:
{
  "horizon": "${horizon}",
  "ihsgOutlook": {
    "bias": "BULLISH|NEUTRAL|BEARISH",
    "targetLow": <IHSG low target as number>,
    "targetHigh": <IHSG high target as number>,
    "confidence": <0.0 to 1.0>,
    "rationale": "2-3 sentence rationale for the IHSG outlook"
  },
  "sectorOutlooks": [
    {
      "sector": "Finance",
      "bias": "BULLISH|NEUTRAL|BEARISH",
      "rationale": "1-2 sentence sector rationale",
      "topPick": "BBCA or null"
    }
  ],
  "macroFactors": ["3-5 key macro factors influencing the outlook"],
  "risks": ["3-4 key downside risks"],
  "catalysts": ["3-4 potential upside catalysts"]
}

Include outlooks for: Finance, Consumer, Technology, Energy, Infrastructure, Property, Healthcare, Mining.
Return ONLY valid JSON, no markdown.`;

  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    max_tokens: 2000,
    messages: [{ role: "user", content: prompt }],
  });

  const content = completion.choices[0]?.message?.content ?? "{}";
  let result: any = {};
  try {
    result = JSON.parse(content);
  } catch {
    const m = content.match(/\{[\s\S]*\}/);
    if (m) { try { result = JSON.parse(m[0]); } catch { /* ignore */ } }
  }

  const currentIhsg = ihsg?.regularMarketPrice ?? 7000;
  res.json({
    horizon: result.horizon ?? horizon,
    ihsgOutlook: result.ihsgOutlook ?? {
      bias: "NEUTRAL",
      targetLow: Math.round(currentIhsg * 0.97),
      targetHigh: Math.round(currentIhsg * 1.03),
      confidence: 0.5,
      rationale: "Market outlook data unavailable.",
    },
    sectorOutlooks: Array.isArray(result.sectorOutlooks) ? result.sectorOutlooks : [],
    macroFactors: Array.isArray(result.macroFactors) ? result.macroFactors : [],
    risks: Array.isArray(result.risks) ? result.risks : [],
    catalysts: Array.isArray(result.catalysts) ? result.catalysts : [],
    generatedAt: new Date().toISOString(),
  });
});

export default router;
