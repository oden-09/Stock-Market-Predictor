import { useState } from "react";
import { useAnalyzeStock } from "@workspace/api-client-react";
import { SignalBadge } from "@/components/StockChange";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Brain, Target, ShieldAlert, Clock, CheckCircle, XCircle, Loader2 } from "lucide-react";
import { Link } from "wouter";

const POPULAR = ["BBCA", "BBRI", "TLKM", "ASII", "BMRI", "GOTO", "UNVR", "KLBF"];

export default function AIAnalysis() {
  const [symbol, setSymbol] = useState("");
  const analyzeStock = useAnalyzeStock();

  function handleAnalyze(sym?: string) {
    const target = (sym ?? symbol).toUpperCase().trim();
    if (!target) return;
    analyzeStock.mutate({ data: { symbol: target } });
  }

  const result = analyzeStock.data;

  const recommendationColor: Record<string, string> = {
    STRONG_BUY: "text-emerald-300 bg-emerald-500/10 border-emerald-500/25",
    BUY: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
    HOLD: "text-amber-400 bg-amber-500/10 border-amber-500/20",
    SELL: "text-red-400 bg-red-500/10 border-red-500/20",
    STRONG_SELL: "text-red-300 bg-red-500/10 border-red-500/25",
  };

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">AI Analysis</h1>
        <p className="text-muted-foreground text-sm mt-0.5">AI-powered stock analysis with real-time IDX data</p>
      </div>

      {/* Input */}
      <div className="bg-card border border-card-border rounded-xl p-5">
        <div className="flex items-center gap-2 mb-1.5">
          <Brain className="w-4 h-4 text-primary" />
          <h2 className="text-sm font-semibold">Analyze a Stock</h2>
        </div>
        <p className="text-xs text-muted-foreground mb-4">Enter an IDX stock symbol to get an AI-powered analysis combining technical indicators and fundamental data.</p>
        <div className="flex gap-2">
          <Input
            placeholder="e.g. BBCA, TLKM, GOTO"
            value={symbol}
            onChange={(e) => setSymbol(e.target.value.toUpperCase())}
            onKeyDown={(e) => e.key === "Enter" && handleAnalyze()}
            className="flex-1"
            data-testid="input-ai-symbol"
          />
          <Button
            onClick={() => handleAnalyze()}
            disabled={!symbol.trim() || analyzeStock.isPending}
            data-testid="btn-analyze"
          >
            {analyzeStock.isPending ? <Loader2 className="w-4 h-4 mr-1.5 animate-spin" /> : <Brain className="w-4 h-4 mr-1.5" />}
            Analyze
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {POPULAR.map((sym) => (
            <button
              key={sym}
              onClick={() => { setSymbol(sym); handleAnalyze(sym); }}
              className="text-xs px-2.5 py-1 rounded-full bg-muted hover:bg-muted/80 transition-colors font-medium"
              data-testid={`quick-analyze-${sym}`}
            >
              {sym}
            </button>
          ))}
        </div>
      </div>

      {/* Loading */}
      {analyzeStock.isPending && (
        <div className="bg-card border border-card-border rounded-xl p-8 text-center">
          <Loader2 className="w-8 h-8 mx-auto mb-3 text-primary animate-spin" />
          <p className="text-sm font-medium">Analyzing {symbol}...</p>
          <p className="text-xs text-muted-foreground mt-1">Fetching market data and generating AI insights</p>
        </div>
      )}

      {/* Error */}
      {analyzeStock.isError && (
        <div className="bg-destructive/10 border border-destructive/25 rounded-xl p-4 text-sm text-destructive">
          Analysis failed. Please try again.
        </div>
      )}

      {/* Result */}
      {result && !analyzeStock.isPending && (
        <div className="space-y-4">
          {/* Header */}
          <div className="bg-card border border-card-border rounded-xl p-5">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-2xl font-bold">{result.symbol}</div>
                <div className="text-sm text-muted-foreground mt-0.5">AI Analysis Result</div>
              </div>
              <div className={`px-4 py-2 rounded-lg border text-sm font-bold tracking-wide ${recommendationColor[result.recommendation] ?? "text-foreground bg-muted border-border"}`}>
                {result.recommendation.replace("_", " ")}
              </div>
            </div>
            <p className="text-sm text-muted-foreground mt-4 leading-relaxed">{result.analysis}</p>
          </div>

          {/* Targets */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-card border border-card-border rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2 text-muted-foreground">
                <Target className="w-4 h-4" />
                <span className="text-xs font-medium">Target Price</span>
              </div>
              <div className="text-xl font-bold text-emerald-400 tabular-nums">
                {result.targetPrice.toLocaleString("id-ID")} IDR
              </div>
            </div>
            <div className="bg-card border border-card-border rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2 text-muted-foreground">
                <ShieldAlert className="w-4 h-4" />
                <span className="text-xs font-medium">Stop-Loss</span>
              </div>
              <div className="text-xl font-bold text-red-400 tabular-nums">
                {result.stopLoss.toLocaleString("id-ID")} IDR
              </div>
            </div>
            <div className="bg-card border border-card-border rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2 text-muted-foreground">
                <Clock className="w-4 h-4" />
                <span className="text-xs font-medium">Time Horizon</span>
              </div>
              <div className="text-sm font-semibold capitalize">{result.timeHorizon}</div>
            </div>
          </div>

          {/* Key Points & Risks */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-card border border-card-border rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle className="w-4 h-4 text-emerald-400" />
                <h3 className="text-sm font-semibold">Key Strengths</h3>
              </div>
              <ul className="space-y-2">
                {result.keyPoints.map((point, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <span className="text-emerald-400 mt-0.5 flex-shrink-0">•</span>
                    {point}
                  </li>
                ))}
              </ul>
            </div>
            <div className="bg-card border border-card-border rounded-xl p-5">
              <div className="flex items-center gap-2 mb-3">
                <XCircle className="w-4 h-4 text-red-400" />
                <h3 className="text-sm font-semibold">Key Risks</h3>
              </div>
              <ul className="space-y-2">
                {result.risks.map((risk, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <span className="text-red-400 mt-0.5 flex-shrink-0">•</span>
                    {risk}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex gap-2">
            <Link href={`/stocks/${result.symbol}`}>
              <Button variant="outline" size="sm">View Technical Charts</Button>
            </Link>
            <Link href="/portfolio">
              <Button variant="outline" size="sm">Add to Portfolio</Button>
            </Link>
          </div>
        </div>
      )}

      {/* Empty state */}
      {!result && !analyzeStock.isPending && (
        <div className="bg-card border border-card-border rounded-xl p-10 text-center">
          <Brain className="w-10 h-10 mx-auto mb-4 text-muted-foreground opacity-40" />
          <p className="text-sm font-medium text-muted-foreground">Enter a stock symbol above to get started</p>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">The AI combines technical indicators (RSI, MACD, Bollinger Bands), fundamental data (P/E, market cap), and current market context to generate a comprehensive analysis.</p>
        </div>
      )}

      {/* Disclaimer */}
      <div className="text-xs text-muted-foreground bg-muted/30 rounded-lg p-3">
        <strong>Disclaimer:</strong> This analysis is for informational purposes only and is not financial advice. Always do your own research and consult a licensed financial advisor before making investment decisions.
      </div>
    </div>
  );
}
