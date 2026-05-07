import TechnicalIndicators from "technicalindicators";

interface Candle {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

function pad<T>(arr: (T | null | undefined)[], len: number): (T | null)[] {
  const padding = new Array(len - arr.length).fill(null);
  return [...padding, ...arr.map((v) => (v === undefined ? null : v))] as (T | null)[];
}

export function computeIndicators(candles: Candle[]) {
  const closes = candles.map((c) => c.close);
  const highs = candles.map((c) => c.high);
  const lows = candles.map((c) => c.low);
  const dates = candles.map((c) => c.date);
  const n = candles.length;

  const sma20Raw = TechnicalIndicators.SMA.calculate({ period: 20, values: closes });
  const sma50Raw = TechnicalIndicators.SMA.calculate({ period: 50, values: closes });
  const ema20Raw = TechnicalIndicators.EMA.calculate({ period: 20, values: closes });
  const rsiRaw = TechnicalIndicators.RSI.calculate({ period: 14, values: closes });
  const macdRaw = TechnicalIndicators.MACD.calculate({
    values: closes,
    fastPeriod: 12,
    slowPeriod: 26,
    signalPeriod: 9,
    SimpleMAOscillator: false,
    SimpleMASignal: false,
  });
  const bbRaw = TechnicalIndicators.BollingerBands.calculate({
    period: 20,
    values: closes,
    stdDev: 2,
  });

  const sma20 = { dates, values: pad(sma20Raw, n) };
  const sma50 = { dates, values: pad(sma50Raw, n) };
  const ema20 = { dates, values: pad(ema20Raw, n) };
  const rsi = { dates, values: pad(rsiRaw, n) };
  const macd = {
    dates,
    macd: pad(macdRaw.map((m) => m.MACD ?? null), n),
    signal: pad(macdRaw.map((m) => m.signal ?? null), n),
    histogram: pad(macdRaw.map((m) => m.histogram ?? null), n),
  };
  const bollingerBands = {
    dates,
    upper: pad(bbRaw.map((b) => b.upper), n),
    middle: pad(bbRaw.map((b) => b.middle), n),
    lower: pad(bbRaw.map((b) => b.lower), n),
  };

  const signals = generateSignals(closes, rsiRaw, macdRaw, bbRaw, sma20Raw);

  return { sma20, sma50, ema20, rsi, macd, bollingerBands, signals };
}

function generateSignals(
  closes: number[],
  rsiRaw: number[],
  macdRaw: { MACD?: number; signal?: number; histogram?: number }[],
  bbRaw: { upper: number; middle: number; lower: number }[],
  sma20Raw: number[]
) {
  const signals = [];
  const lastClose = closes[closes.length - 1];
  const lastRsi = rsiRaw[rsiRaw.length - 1];
  const prevRsi = rsiRaw[rsiRaw.length - 2];
  const lastMacd = macdRaw[macdRaw.length - 1];
  const prevMacd = macdRaw[macdRaw.length - 2];
  const lastBb = bbRaw[bbRaw.length - 1];
  const lastSma20 = sma20Raw[sma20Raw.length - 1];

  if (lastRsi !== undefined) {
    if (lastRsi < 30) {
      signals.push({ indicator: "RSI", signal: "BUY", strength: "STRONG", description: `RSI at ${lastRsi.toFixed(1)} — oversold territory, potential reversal` });
    } else if (lastRsi > 70) {
      signals.push({ indicator: "RSI", signal: "SELL", strength: "STRONG", description: `RSI at ${lastRsi.toFixed(1)} — overbought territory, consider taking profit` });
    } else if (lastRsi < 40 && prevRsi !== undefined && prevRsi <= lastRsi) {
      signals.push({ indicator: "RSI", signal: "BUY", strength: "MODERATE", description: `RSI at ${lastRsi.toFixed(1)} — recovering from oversold` });
    } else if (lastRsi > 60 && prevRsi !== undefined && prevRsi >= lastRsi) {
      signals.push({ indicator: "RSI", signal: "SELL", strength: "MODERATE", description: `RSI at ${lastRsi.toFixed(1)} — overbought momentum fading` });
    } else {
      signals.push({ indicator: "RSI", signal: "NEUTRAL", strength: "WEAK", description: `RSI at ${lastRsi.toFixed(1)} — neutral zone` });
    }
  }

  if (lastMacd?.MACD !== undefined && lastMacd?.signal !== undefined) {
    const macdCrossUp = prevMacd?.MACD !== undefined && prevMacd?.signal !== undefined &&
      prevMacd.MACD < prevMacd.signal && lastMacd.MACD > lastMacd.signal;
    const macdCrossDown = prevMacd?.MACD !== undefined && prevMacd?.signal !== undefined &&
      prevMacd.MACD > prevMacd.signal && lastMacd.MACD < lastMacd.signal;

    if (macdCrossUp) {
      signals.push({ indicator: "MACD", signal: "BUY", strength: "STRONG", description: "MACD crossed above signal line — bullish crossover" });
    } else if (macdCrossDown) {
      signals.push({ indicator: "MACD", signal: "SELL", strength: "STRONG", description: "MACD crossed below signal line — bearish crossover" });
    } else if (lastMacd.MACD > lastMacd.signal && (lastMacd.histogram ?? 0) > 0) {
      signals.push({ indicator: "MACD", signal: "BUY", strength: "MODERATE", description: "MACD above signal — bullish momentum" });
    } else if (lastMacd.MACD < lastMacd.signal) {
      signals.push({ indicator: "MACD", signal: "SELL", strength: "MODERATE", description: "MACD below signal — bearish momentum" });
    } else {
      signals.push({ indicator: "MACD", signal: "NEUTRAL", strength: "WEAK", description: "MACD near signal — no clear trend" });
    }
  }

  if (lastBb && lastClose) {
    const bbWidth = lastBb.upper - lastBb.lower;
    const pct = bbWidth > 0 ? (lastClose - lastBb.lower) / bbWidth : 0.5;
    if (pct < 0.1) {
      signals.push({ indicator: "Bollinger Bands", signal: "BUY", strength: "MODERATE", description: "Price near lower band — potential bounce" });
    } else if (pct > 0.9) {
      signals.push({ indicator: "Bollinger Bands", signal: "SELL", strength: "MODERATE", description: "Price near upper band — potential reversal" });
    } else {
      signals.push({ indicator: "Bollinger Bands", signal: "NEUTRAL", strength: "WEAK", description: `Price at ${(pct * 100).toFixed(0)}% of band width` });
    }
  }

  if (lastSma20 && lastClose) {
    if (lastClose > lastSma20 * 1.02) {
      signals.push({ indicator: "SMA-20", signal: "BUY", strength: "MODERATE", description: "Price trading above 20-day MA — uptrend" });
    } else if (lastClose < lastSma20 * 0.98) {
      signals.push({ indicator: "SMA-20", signal: "SELL", strength: "MODERATE", description: "Price trading below 20-day MA — downtrend" });
    } else {
      signals.push({ indicator: "SMA-20", signal: "NEUTRAL", strength: "WEAK", description: "Price near 20-day MA — consolidating" });
    }
  }

  return signals;
}

export function computePrediction(
  symbol: string,
  signals: ReturnType<typeof generateSignals>,
  lastClose: number
) {
  const buyCount = signals.filter((s) => s.signal === "BUY").length;
  const sellCount = signals.filter((s) => s.signal === "SELL").length;
  const strongBuy = signals.filter((s) => s.signal === "BUY" && s.strength === "STRONG").length;
  const strongSell = signals.filter((s) => s.signal === "SELL" && s.strength === "STRONG").length;

  let overallSignal: string;
  let confidence: number;
  let targetMultiplier: number;
  let stopMultiplier: number;
  let riskLevel: string;

  const score = strongBuy * 2 + buyCount - strongSell * 2 - sellCount;

  if (score >= 4) {
    overallSignal = "STRONG_BUY";
    confidence = Math.min(0.85, 0.60 + score * 0.05);
    targetMultiplier = 1.08;
    stopMultiplier = 0.95;
    riskLevel = "LOW";
  } else if (score >= 2) {
    overallSignal = "BUY";
    confidence = Math.min(0.75, 0.55 + score * 0.05);
    targetMultiplier = 1.05;
    stopMultiplier = 0.96;
    riskLevel = "MEDIUM";
  } else if (score <= -4) {
    overallSignal = "STRONG_SELL";
    confidence = Math.min(0.85, 0.60 + Math.abs(score) * 0.05);
    targetMultiplier = 0.93;
    stopMultiplier = 1.04;
    riskLevel = "VERY_HIGH";
  } else if (score <= -2) {
    overallSignal = "SELL";
    confidence = Math.min(0.75, 0.55 + Math.abs(score) * 0.05);
    targetMultiplier = 0.96;
    stopMultiplier = 1.03;
    riskLevel = "HIGH";
  } else {
    overallSignal = "NEUTRAL";
    confidence = 0.50;
    targetMultiplier = 1.03;
    stopMultiplier = 0.97;
    riskLevel = "MEDIUM";
  }

  return {
    symbol,
    overallSignal,
    confidence,
    targetPrice: Math.round(lastClose * targetMultiplier),
    stopLoss: Math.round(lastClose * stopMultiplier),
    signals,
    summary: buildSummary(overallSignal, buyCount, sellCount, signals.length),
    riskLevel,
  };
}

function buildSummary(signal: string, buyCount: number, sellCount: number, total: number): string {
  const map: Record<string, string> = {
    STRONG_BUY: `Strong bullish signal: ${buyCount} of ${total} indicators point to buying. Technical setup is favorable for entry.`,
    BUY: `Moderately bullish: ${buyCount} of ${total} indicators lean positive. Consider accumulating on dips.`,
    NEUTRAL: `Mixed signals: ${buyCount} buy vs ${sellCount} sell indicators. Wait for clearer trend confirmation.`,
    SELL: `Moderately bearish: ${sellCount} of ${total} indicators lean negative. Consider reducing exposure.`,
    STRONG_SELL: `Strong bearish signal: ${sellCount} of ${total} indicators point to selling. Protect capital with stop-loss.`,
  };
  return map[signal] ?? "Mixed technical signals.";
}
