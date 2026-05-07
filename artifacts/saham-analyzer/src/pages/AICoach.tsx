import { useState } from "react";
import { useGetPortfolioFeedback, useGetMarketPrediction } from "@workspace/api-client-react";
import { Link } from "wouter";
import {
  GraduationCap, TrendingUp, TrendingDown, Minus,
  CheckCircle, XCircle, Zap, RefreshCw, Loader2,
  ChevronUp, ChevronDown, BarChart2, AlertTriangle,
  Target, Shield, Sparkles, Clock
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer, Tooltip } from "recharts";
import { cn } from "@/lib/utils";

const HORIZONS = [
  { value: "1w", label: "1 Week" },
  { value: "1m", label: "1 Month" },
  { value: "3m", label: "3 Months" },
] as const;
type Horizon = "1w" | "1m" | "3m";

function gradeColor(grade: string): string {
  if (grade.startsWith("A")) return "text-emerald-400";
  if (grade.startsWith("B")) return "text-sky-400";
  if (grade.startsWith("C")) return "text-amber-400";
  return "text-red-400";
}

function biasColors(bias: string) {
  if (bias === "BULLISH") return { text: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/25", icon: TrendingUp };
  if (bias === "BEARISH") return { text: "text-red-400", bg: "bg-red-500/10 border-red-500/25", icon: TrendingDown };
  return { text: "text-amber-400", bg: "bg-amber-500/10 border-amber-500/25", icon: Minus };
}

function priorityBadge(priority: string) {
  if (priority === "HIGH") return "bg-red-500/15 text-red-400 border-red-500/25";
  if (priority === "MEDIUM") return "bg-amber-500/15 text-amber-400 border-amber-500/25";
  return "bg-sky-500/15 text-sky-400 border-sky-500/25";
}

export default function AICoach() {
  const [horizon, setHorizon] = useState<Horizon>("1m");

  const feedback = useGetPortfolioFeedback();
  const prediction = useGetMarketPrediction();

  function handleFeedback() {
    feedback.mutate({ data: { includeMarketContext: true } });
  }

  function handlePrediction() {
    prediction.mutate({ data: { horizon } });
  }

  const feedbackData = feedback.data;
  const predictionData = prediction.data;

  // Build radar data for sector outlooks
  const radarData = predictionData?.sectorOutlooks?.map((s) => ({
    sector: s.sector.slice(0, 6),
    score: s.bias === "BULLISH" ? 100 : s.bias === "BEARISH" ? 10 : 50,
  })) ?? [];

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
            <GraduationCap className="w-6 h-6 text-primary" />
            AI Coach
          </h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            Portfolio feedback and IDX market predictions powered by AI
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6">

        {/* ── Portfolio Feedback Panel ─────────────────────────────────── */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              Portfolio Feedback
            </h2>
            <Button
              size="sm"
              onClick={handleFeedback}
              disabled={feedback.isPending}
              data-testid="btn-get-feedback"
            >
              {feedback.isPending
                ? <><Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />Analyzing…</>
                : <><RefreshCw className="w-3.5 h-3.5 mr-1.5" />Get Feedback</>}
            </Button>
          </div>

          {!feedbackData && !feedback.isPending && (
            <div className="bg-card border border-card-border rounded-xl p-8 text-center">
              <GraduationCap className="w-10 h-10 mx-auto mb-3 text-muted-foreground opacity-40" />
              <p className="text-sm font-medium text-muted-foreground">
                Click "Get Feedback" for a full AI review of your portfolio
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                The AI will grade your holdings, identify strengths and weaknesses, and give you specific action items.
              </p>
              <Link href="/portfolio" className="mt-3 inline-block">
                <Button variant="outline" size="sm" className="mt-3">
                  View Portfolio First
                </Button>
              </Link>
            </div>
          )}

          {feedback.isPending && (
            <div className="bg-card border border-card-border rounded-xl p-8 text-center">
              <Loader2 className="w-8 h-8 mx-auto mb-3 text-primary animate-spin" />
              <p className="text-sm font-medium">Reviewing your portfolio…</p>
              <p className="text-xs text-muted-foreground mt-1">Fetching live prices and analyzing your positions</p>
            </div>
          )}

          {feedbackData && !feedback.isPending && (
            <div className="space-y-3">
              {/* Grade Card */}
              <div className="bg-card border border-card-border rounded-xl p-5 flex items-center gap-5">
                <div className="text-center flex-shrink-0">
                  <div className={`text-5xl font-black tabular-nums ${gradeColor(feedbackData.overallGrade)}`}>
                    {feedbackData.overallGrade}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">Portfolio Grade</div>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-muted-foreground leading-relaxed">{feedbackData.summary}</p>
                  <div className="flex items-center gap-1.5 mt-2 text-xs text-muted-foreground">
                    <Clock className="w-3 h-3" />
                    {new Date(feedbackData.generatedAt).toLocaleString("id-ID")}
                  </div>
                </div>
              </div>

              {/* Strengths & Weaknesses */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-card border border-card-border rounded-xl p-4">
                  <div className="flex items-center gap-1.5 mb-3 text-emerald-400">
                    <CheckCircle className="w-3.5 h-3.5" />
                    <span className="text-xs font-semibold">Strengths</span>
                  </div>
                  <ul className="space-y-1.5">
                    {feedbackData.strengths.map((s, i) => (
                      <li key={i} className="flex items-start gap-1.5 text-xs text-muted-foreground">
                        <span className="text-emerald-400 flex-shrink-0 mt-0.5">•</span>
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="bg-card border border-card-border rounded-xl p-4">
                  <div className="flex items-center gap-1.5 mb-3 text-red-400">
                    <XCircle className="w-3.5 h-3.5" />
                    <span className="text-xs font-semibold">Weaknesses</span>
                  </div>
                  <ul className="space-y-1.5">
                    {feedbackData.weaknesses.map((w, i) => (
                      <li key={i} className="flex items-start gap-1.5 text-xs text-muted-foreground">
                        <span className="text-red-400 flex-shrink-0 mt-0.5">•</span>
                        {w}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Risk & Diversification */}
              <div className="bg-card border border-card-border rounded-xl p-4 space-y-3">
                <div>
                  <div className="flex items-center gap-1.5 mb-1.5 text-amber-400">
                    <Shield className="w-3.5 h-3.5" />
                    <span className="text-xs font-semibold">Risk Assessment</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{feedbackData.riskAssessment}</p>
                </div>
                <div className="border-t border-border pt-3">
                  <div className="flex items-center gap-1.5 mb-1.5 text-sky-400">
                    <BarChart2 className="w-3.5 h-3.5" />
                    <span className="text-xs font-semibold">Diversification Advice</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{feedbackData.diversificationAdvice}</p>
                </div>
              </div>

              {/* Action Items */}
              <div className="bg-card border border-card-border rounded-xl p-4">
                <div className="flex items-center gap-1.5 mb-3">
                  <Zap className="w-3.5 h-3.5 text-primary" />
                  <span className="text-xs font-semibold">Action Items</span>
                </div>
                <div className="space-y-2.5">
                  {feedbackData.actionItems.map((item, i) => (
                    <div key={i} className="flex items-start gap-3 p-3 rounded-lg bg-muted/30" data-testid={`action-item-${i}`}>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border flex-shrink-0 mt-0.5 ${priorityBadge(item.priority)}`}>
                        {item.priority}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold text-foreground">
                          {item.symbol && (
                            <Link href={`/stocks/${item.symbol}`} className="text-primary hover:underline mr-1">
                              [{item.symbol}]
                            </Link>
                          )}
                          {item.action}
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">{item.rationale}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── Market Prediction Panel ──────────────────────────────────── */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Target className="w-4 h-4 text-primary" />
              Index Predictions
            </h2>
            <div className="flex items-center gap-2">
              <div className="flex bg-muted rounded-lg p-0.5">
                {HORIZONS.map((h) => (
                  <button
                    key={h.value}
                    onClick={() => setHorizon(h.value)}
                    className={cn(
                      "px-2.5 py-1 rounded-md text-xs font-medium transition-all",
                      horizon === h.value
                        ? "bg-card text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                    data-testid={`horizon-${h.value}`}
                  >
                    {h.label}
                  </button>
                ))}
              </div>
              <Button
                size="sm"
                onClick={handlePrediction}
                disabled={prediction.isPending}
                data-testid="btn-predict"
              >
                {prediction.isPending
                  ? <><Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />Predicting…</>
                  : <><Sparkles className="w-3.5 h-3.5 mr-1.5" />Predict</>}
              </Button>
            </div>
          </div>

          {!predictionData && !prediction.isPending && (
            <div className="bg-card border border-card-border rounded-xl p-8 text-center">
              <TrendingUp className="w-10 h-10 mx-auto mb-3 text-muted-foreground opacity-40" />
              <p className="text-sm font-medium text-muted-foreground">
                Select a time horizon and click "Predict"
              </p>
              <p className="text-xs text-muted-foreground mt-1 max-w-xs mx-auto">
                The AI analyzes macro conditions, BI policy, USD/IDR, commodity prices, and sector momentum to forecast IHSG and sector trends.
              </p>
            </div>
          )}

          {prediction.isPending && (
            <div className="bg-card border border-card-border rounded-xl p-8 text-center">
              <Loader2 className="w-8 h-8 mx-auto mb-3 text-primary animate-spin" />
              <p className="text-sm font-medium">Generating market prediction…</p>
              <p className="text-xs text-muted-foreground mt-1">Analyzing macro factors and sector momentum</p>
            </div>
          )}

          {predictionData && !prediction.isPending && (
            <div className="space-y-3">
              {/* IHSG Outlook */}
              {(() => {
                const c = biasColors(predictionData.ihsgOutlook.bias);
                const Icon = c.icon;
                return (
                  <div className={`bg-card border rounded-xl p-5 ${c.bg}`} data-testid="ihsg-outlook">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <Icon className={`w-4 h-4 ${c.text}`} />
                          <span className={`text-sm font-bold ${c.text}`}>
                            IHSG — {predictionData.ihsgOutlook.bias}
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5 capitalize">
                          {predictionData.horizon === "1w" ? "1 Week" : predictionData.horizon === "1m" ? "1 Month" : "3 Month"} outlook
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-muted-foreground">Target Range</div>
                        <div className="text-sm font-bold tabular-nums">
                          {predictionData.ihsgOutlook.targetLow.toLocaleString("id-ID")}
                          <span className="text-muted-foreground mx-1">–</span>
                          {predictionData.ihsgOutlook.targetHigh.toLocaleString("id-ID")}
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {(predictionData.ihsgOutlook.confidence * 100).toFixed(0)}% confidence
                        </div>
                      </div>
                    </div>
                    {/* Confidence bar */}
                    <div className="h-1.5 rounded-full bg-black/20 overflow-hidden mb-3">
                      <div
                        className={`h-full rounded-full ${predictionData.ihsgOutlook.bias === "BULLISH" ? "bg-emerald-400" : predictionData.ihsgOutlook.bias === "BEARISH" ? "bg-red-400" : "bg-amber-400"}`}
                        style={{ width: `${(predictionData.ihsgOutlook.confidence * 100).toFixed(0)}%` }}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">{predictionData.ihsgOutlook.rationale}</p>
                  </div>
                );
              })()}

              {/* Sector Radar */}
              {radarData.length > 0 && (
                <div className="bg-card border border-card-border rounded-xl p-4">
                  <div className="text-xs font-semibold mb-2 text-muted-foreground">Sector Sentiment Radar</div>
                  <ResponsiveContainer width="100%" height={180}>
                    <RadarChart data={radarData} margin={{ top: 5, right: 20, bottom: 5, left: 20 }}>
                      <PolarGrid stroke="hsl(220 14% 18%)" />
                      <PolarAngleAxis dataKey="sector" tick={{ fontSize: 9, fill: "hsl(214 14% 55%)" }} />
                      <Radar name="Sentiment" dataKey="score" stroke="hsl(173 80% 42%)" fill="hsl(173 80% 42%)" fillOpacity={0.25} />
                      <Tooltip
                        contentStyle={{ background: "hsl(220 16% 10%)", border: "1px solid hsl(220 14% 18%)", borderRadius: 8, fontSize: 11 }}
                        formatter={(v: number) => [v >= 75 ? "Bullish" : v <= 25 ? "Bearish" : "Neutral", "Sentiment"]}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              )}

              {/* Sector Outlooks */}
              <div className="bg-card border border-card-border rounded-xl p-4">
                <div className="text-xs font-semibold mb-3">Sector Outlooks</div>
                <div className="space-y-2">
                  {predictionData.sectorOutlooks.map((s, i) => {
                    const c = biasColors(s.bias);
                    const Icon = c.icon;
                    return (
                      <div key={i} className="flex items-start gap-3 py-2 border-b border-border/50 last:border-0" data-testid={`sector-${s.sector}`}>
                        <div className="flex items-center gap-1.5 w-28 flex-shrink-0">
                          <Icon className={`w-3 h-3 ${c.text}`} />
                          <span className="text-xs font-medium">{s.sector}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs text-muted-foreground leading-snug">{s.rationale}</p>
                          {s.topPick && (
                            <Link href={`/stocks/${s.topPick}`}>
                              <span className="text-[10px] text-primary hover:underline mt-0.5 inline-block">
                                Top pick: {s.topPick}
                              </span>
                            </Link>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Macro Factors, Risks, Catalysts */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-card border border-card-border rounded-xl p-3">
                  <div className="text-xs font-semibold mb-2 text-muted-foreground">Macro Factors</div>
                  <ul className="space-y-1.5">
                    {predictionData.macroFactors.map((f, i) => (
                      <li key={i} className="flex items-start gap-1.5 text-xs text-muted-foreground">
                        <span className="text-sky-400 flex-shrink-0">•</span>{f}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="bg-card border border-card-border rounded-xl p-3">
                  <div className="text-xs font-semibold mb-2 text-muted-foreground">Downside Risks</div>
                  <ul className="space-y-1.5">
                    {predictionData.risks.map((r, i) => (
                      <li key={i} className="flex items-start gap-1.5 text-xs text-muted-foreground">
                        <span className="text-red-400 flex-shrink-0">•</span>{r}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="bg-card border border-card-border rounded-xl p-3">
                  <div className="text-xs font-semibold mb-2 text-muted-foreground">Upside Catalysts</div>
                  <ul className="space-y-1.5">
                    {predictionData.catalysts.map((c, i) => (
                      <li key={i} className="flex items-start gap-1.5 text-xs text-muted-foreground">
                        <span className="text-emerald-400 flex-shrink-0">•</span>{c}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="text-xs text-muted-foreground bg-muted/30 rounded-lg p-2.5 flex items-center gap-2">
                <Clock className="w-3 h-3 flex-shrink-0" />
                Generated: {new Date(predictionData.generatedAt).toLocaleString("id-ID")}
                <span className="mx-1">·</span>
                For informational purposes only. Not financial advice.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
