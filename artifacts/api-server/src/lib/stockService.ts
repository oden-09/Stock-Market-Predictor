import YahooFinance from "yahoo-finance2";
import { logger } from "./logger";

const yahooFinance = new YahooFinance();

export function toJKSymbol(symbol: string): string {
  if (symbol.startsWith("^")) return symbol;
  if (symbol.endsWith(".JK")) return symbol;
  return `${symbol.toUpperCase()}.JK`;
}

export async function getQuote(symbol: string) {
  try {
    const jk = toJKSymbol(symbol);
    const quote = await yahooFinance.quote(jk);
    return quote;
  } catch (err) {
    logger.error({ err, symbol }, "Failed to fetch quote");
    return null;
  }
}

export async function getHistory(symbol: string, period: string = "6mo") {
  try {
    const jk = toJKSymbol(symbol);
    const periodMap: Record<string, { period1: Date }> = {
      "1d": { period1: daysAgo(1) },
      "5d": { period1: daysAgo(5) },
      "1mo": { period1: daysAgo(30) },
      "3mo": { period1: daysAgo(90) },
      "6mo": { period1: daysAgo(180) },
      "1y": { period1: daysAgo(365) },
      "2y": { period1: daysAgo(730) },
      "5y": { period1: daysAgo(1825) },
    };

    const opts = periodMap[period] ?? periodMap["6mo"];
    const interval = period === "1d" ? "1m" : period === "5d" ? "15m" : "1d";

    const historical = await yahooFinance.chart(jk, {
      period1: opts.period1,
      interval: interval as "1m" | "15m" | "1d",
    });

    return historical;
  } catch (err) {
    logger.error({ err, symbol }, "Failed to fetch history");
    return null;
  }
}

export async function searchStocks(query: string) {
  try {
    const results = await yahooFinance.search(query, {
      lang: "en-US",
      quotesCount: 10,
      newsCount: 0,
    });
    return results.quotes?.filter(
      (q) =>
        q.exchange === "JKT" ||
        (q.symbol && q.symbol.endsWith(".JK"))
    ) ?? [];
  } catch (err) {
    logger.error({ err, query }, "Failed to search stocks");
    return [];
  }
}

function daysAgo(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}

export const IDX_POPULAR = [
  { symbol: "BBCA", name: "Bank Central Asia Tbk" },
  { symbol: "BBRI", name: "Bank Rakyat Indonesia Tbk" },
  { symbol: "TLKM", name: "Telekomunikasi Indonesia Tbk" },
  { symbol: "ASII", name: "Astra International Tbk" },
  { symbol: "BMRI", name: "Bank Mandiri Tbk" },
  { symbol: "GOTO", name: "GoTo Gojek Tokopedia Tbk" },
  { symbol: "BBNI", name: "Bank Negara Indonesia Tbk" },
  { symbol: "UNVR", name: "Unilever Indonesia Tbk" },
  { symbol: "ICBP", name: "Indofood CBP Sukses Makmur Tbk" },
  { symbol: "KLBF", name: "Kalbe Farma Tbk" },
];
