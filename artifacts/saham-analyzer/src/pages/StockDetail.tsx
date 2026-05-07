import { useState } from "react";
import { useParams, Link } from "wouter";
import {
  useGetStock,
  useGetStockIndicators,
  useGetStockPrediction,
  getGetStockQueryKey,
  getGetStockIndicatorsQueryKey,
  getGetStockPredictionQueryKey,
  useAddToWatchlist,
  useRemoveFromWatchlist,
  useGetWatchlist,
  getGetWatchlistQueryKey,
} from "@workspace/api-client-react";
import { StockChange, SignalBadge, formatNumber } from "@/components/StockChange";
import {
  ComposedChart, Line, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, ReferenceLine
} from "recharts";
import { ArrowLeft, Star, StarOff, TrendingUp, TrendingDown, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const PERIODS = ["1mo", "3mo", "6mo", "1y", "2y"] as const;
type Period = typeof PERIODS[number];

export default function StockDetail() {
  const { symbol } = useParams<{ symbol: string }>();
  const [period, setPeriod] = useState<Period>("6mo");
  const qc = useQueryClient();
  const { toast } = useToast();

  const { data: stock, isLoading } = useGetStock(symbol!, { period }, {
    query: { enabled: !!symbol, queryKey: getGetStockQueryKey(symbol!, { period }) },
  });

  const { data: indicators, isLoading: indicatorsLoading } = useGetStockIndicators(symbol!, { period }, {
    query: { enabled: !!symbol, queryKey: getGetStockIndicatorsQueryKey(symbol!, { period }) },
  });

  const { data: prediction } = useGetStockPrediction(symbol!, {
    query: { enabled: !!symbol, queryKey: getGetStockPredictionQueryKey(symbol!) },
  });

  const { data: watchlist } = useGetWatchlist({
    query: { queryKey: getGetWatchlistQueryKey() },
  });

  const inWatchlist = watchlist?.some((w) => w.symbol === symbol?.toUpperCase());
  const addToWatchlist = useAddToWatchlist();
  const removeFromWatchlist = useRemoveFromWatchlist();

  function toggleWatchlist() {
    if (inWatchlist) {
      removeFromWatchlist.mutate({ symbol: symbol!.toUpperCase() }, {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getGetWatchlistQueryKey() });
          toast({ title: "Removed from watchlist" });
        },
      });
    } else {
      addToWatchlist.mutate({ data: { symbol: symbol!.toUpperCase(), name: stock?.name ?? symbol! } }, {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getGetWatchlistQueryKey() });
          toast({ title: "Added to watchlist" });
        },
      });
    }
  }

  // Combine candles with indicator overlays
  const chartData = stock?.candles?.map((c, i) => {
    const sma20 = indicators?.sma20?.values?.[i] ?? null;
    const sma50 = indicators?.sma50?.values?.[i] ?? null;
    const ema20 = indicators?.ema20?.values?.[i] ?? null;
    return { ...c, sma20, sma50, ema20 };
  }) ?? [];

  const rsiData = indicators?.rsi?.dates?.map((d, i) => ({
    date: d,
    value: indicators.rsi.values[i],
  })) ?? [];

  const macdData = indicators?.macd?.dates?.map((d, i) => ({
    date: d,
    macd: indicators.macd.macd[i],
    signal: indicators.macd.signal[i],
    histogram: indicators.macd.histogram[i],
  })) ?? [];

  const overallSignalColor: Record<string, string> = {
    STRONG_BUY: "text-emerald-300",
    BUY: "text-emerald-400",
    NEUTRAL: "text-amber-400",
    SELL: "text-red-400",
    STRONG_SELL: "text-red-300",
  };

  const tooltipStyle = {
    contentStyle: { background: "hsl(220 16% 10%)", border: "1px solid hsl(220 14% 18%)", borderRadius: 8, fontSize: 11 },
  };

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <div className="h-8 bg-muted rounded w-48 animate-pulse" />
        <div className="h-64 bg-card border border-card-border rounded-xl animate-pulse" />
        <div className="h-32 bg-card border border-card-border rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!stock) {
    return (
      <div className="p-6">
        <div className="text-muted-foreground">Stock not found: {symbol}</div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <Link href="/stocks">
            <button className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground text-sm mb-3 transition-colors" data-testid="btn-back">
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold">{stock.symbol}</h1>
            {prediction && (
              <span className={`text-sm font-semibold ${overallSignalColor[prediction.overallSignal] ?? "text-muted-foreground"}`}>
                {prediction.overallSignal.replace("_", " ")}
              </span>
            )}
          </div>
          <p className="text-muted-foreground mt-0.5">{stock.name}</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={toggleWatchlist} data-testid="btn-watchlist">
            {inWatchlist ? <StarOff className="w-4 h-4 mr-1.5" /> : <Star className="w-4 h-4 mr-1.5" />}
            {inWatchlist ? "Unwatch" : "Watch"}
          </Button>
          <Link href="/ai-analysis">
            <Button size="sm" className="bg-primary/90 hover:bg-primary">AI Analysis</Button>
          </Link>
        </div>
      </div>

      {/* Price Info */}
      <div className="grid grid-cols-4 gap-3">
        <div className="bg-card border border-card-border rounded-xl p-4 col-span-2">
          <div className="text-3xl font-bold tabular-nums">{stock.currentPrice.toLocaleString("id-ID")}</div>
          <div className="flex items-center gap-2 mt-1">
            <StockChange value={stock.changePercent} />
            <span className="text-sm text-muted-foreground">
              {stock.change > 0 ? "+" : ""}{stock.change.toFixed(0)} IDR
            </span>
          </div>
        </div>
        <div className="bg-card border border-card-border rounded-xl p-4 space-y-2">
          <MetaRow label="Market Cap" value={formatNumber(stock.marketCap)} />
          <MetaRow label="P/E Ratio" value={stock.peRatio?.toFixed(1) ?? "—"} />
          <MetaRow label="Div Yield" value={stock.dividendYield ? `${(stock.dividendYield * 100).toFixed(2)}%` : "—"} />
        </div>
        <div className="bg-card border border-card-border rounded-xl p-4 space-y-2">
          <MetaRow label="52W High" value={stock.week52High?.toLocaleString("id-ID") ?? "—"} />
          <MetaRow label="52W Low" value={stock.week52Low?.toLocaleString("id-ID") ?? "—"} />
          <MetaRow label="Avg Vol" value={formatNumber(stock.avgVolume)} />
        </div>
      </div>

      {/* Period Selector */}
      <div className="flex gap-1">
        {PERIODS.map((p) => (
          <button
            key={p}
            onClick={() => setPeriod(p)}
            className={`px-3 py-1 rounded text-sm font-medium transition-all ${period === p ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground hover:bg-muted"}`}
            data-testid={`period-${p}`}
          >
            {p}
          </button>
        ))}
      </div>

      {/* Price Chart */}
      <div className="bg-card border border-card-border rounded-xl p-5">
        <h3 className="text-sm font-semibold mb-4">Price + Moving Averages</h3>
        <ResponsiveContainer width="100%" height={260}>
          <ComposedChart data={chartData} margin={{ top: 5, right: 5, bottom: 5, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(220 14% 15%)" />
            <XAxis dataKey="date" tick={{ fontSize: 10, fill: "hsl(214 14% 55%)" }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
            <YAxis tick={{ fontSize: 10, fill: "hsl(214 14% 55%)" }} axisLine={false} tickLine={false} domain={["auto", "auto"]} tickFormatter={(v) => v.toLocaleString("id-ID")} width={70} />
            <Tooltip {...tooltipStyle} formatter={(v: number) => [v?.toLocaleString("id-ID") ?? "—", ""]} />
            <Bar dataKey="close" name="Close" fill="hsl(220 14% 18%)" radius={[1, 1, 0, 0]} opacity={0.7} />
            <Line dataKey="sma20" name="SMA 20" stroke="hsl(38 90% 55%)" dot={false} strokeWidth={1.5} connectNulls />
            <Line dataKey="sma50" name="SMA 50" stroke="hsl(260 70% 60%)" dot={false} strokeWidth={1.5} connectNulls />
            <Line dataKey="ema20" name="EMA 20" stroke="hsl(173 80% 42%)" dot={false} strokeWidth={1.5} connectNulls />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* RSI */}
      <div className="bg-card border border-card-border rounded-xl p-5">
        <h3 className="text-sm font-semibold mb-4">RSI (14)</h3>
        <ResponsiveContainer width="100%" height={120}>
          <ComposedChart data={rsiData} margin={{ top: 5, right: 5, bottom: 5, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(220 14% 15%)" />
            <XAxis dataKey="date" tick={{ fontSize: 9, fill: "hsl(214 14% 55%)" }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
            <YAxis domain={[0, 100]} tick={{ fontSize: 9, fill: "hsl(214 14% 55%)" }} axisLine={false} tickLine={false} width={30} />
            <Tooltip {...tooltipStyle} formatter={(v: number) => [v?.toFixed(1) ?? "—", "RSI"]} />
            <ReferenceLine y={70} stroke="hsl(0 80% 55%)" strokeDasharray="4 4" strokeWidth={1} />
            <ReferenceLine y={30} stroke="hsl(142 70% 45%)" strokeDasharray="4 4" strokeWidth={1} />
            <Line dataKey="value" name="RSI" stroke="hsl(173 80% 42%)" dot={false} strokeWidth={2} connectNulls />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* MACD */}
      <div className="bg-card border border-card-border rounded-xl p-5">
        <h3 className="text-sm font-semibold mb-4">MACD (12,26,9)</h3>
        <ResponsiveContainer width="100%" height={120}>
          <ComposedChart data={macdData} margin={{ top: 5, right: 5, bottom: 5, left: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(220 14% 15%)" />
            <XAxis dataKey="date" tick={{ fontSize: 9, fill: "hsl(214 14% 55%)" }} axisLine={false} tickLine={false} interval="preserveStartEnd" />
            <YAxis tick={{ fontSize: 9, fill: "hsl(214 14% 55%)" }} axisLine={false} tickLine={false} width={40} />
            <Tooltip {...tooltipStyle} formatter={(v: number) => [v?.toFixed(2) ?? "—", ""]} />
            <ReferenceLine y={0} stroke="hsl(220 14% 22%)" strokeWidth={1} />
            <Bar dataKey="histogram" name="Histogram" fill="hsl(173 80% 42%)" opacity={0.5} />
            <Line dataKey="macd" name="MACD" stroke="hsl(173 80% 42%)" dot={false} strokeWidth={1.5} connectNulls />
            <Line dataKey="signal" name="Signal" stroke="hsl(38 90% 55%)" dot={false} strokeWidth={1.5} connectNulls />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Signals Panel */}
      {indicators?.signals && (
        <div className="bg-card border border-card-border rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold">Technical Signals</h3>
            {prediction && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Confidence:</span>
                <div className="w-20 h-1.5 rounded-full bg-muted overflow-hidden">
                  <div className="h-full bg-primary rounded-full" style={{ width: `${(prediction.confidence * 100).toFixed(0)}%` }} />
                </div>
                <span className="text-xs font-medium">{(prediction.confidence * 100).toFixed(0)}%</span>
              </div>
            )}
          </div>
          <div className="space-y-2">
            {indicators.signals.map((sig, i) => (
              <div key={i} className="flex items-start gap-3 py-2.5 px-3 rounded-lg bg-muted/30">
                <div className="pt-0.5">
                  <SignalBadge signal={sig.signal} strength={sig.strength} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold text-foreground">{sig.indicator}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{sig.description}</div>
                </div>
              </div>
            ))}
          </div>
          {prediction && (
            <div className="mt-4 pt-4 border-t border-border grid grid-cols-3 gap-4">
              <div className="text-center">
                <div className="text-xs text-muted-foreground">Signal</div>
                <div className={`font-bold text-sm mt-1 ${overallSignalColor[prediction.overallSignal]}`}>
                  {prediction.overallSignal.replace("_", " ")}
                </div>
              </div>
              <div className="text-center">
                <div className="text-xs text-muted-foreground">Target</div>
                <div className="font-bold text-sm mt-1 text-emerald-400">
                  {prediction.targetPrice.toLocaleString("id-ID")}
                </div>
              </div>
              <div className="text-center">
                <div className="text-xs text-muted-foreground">Stop-Loss</div>
                <div className="font-bold text-sm mt-1 text-red-400">
                  {prediction.stopLoss.toLocaleString("id-ID")}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-xs font-medium tabular-nums">{value}</span>
    </div>
  );
}
