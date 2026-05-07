import {
  useGetPortfolioRisk,
  getGetPortfolioRiskQueryKey,
} from "@workspace/api-client-react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { Shield, AlertTriangle, TrendingDown, Activity, Info } from "lucide-react";
import { formatNumber } from "@/components/StockChange";

const COLORS = ["hsl(173 80% 42%)", "hsl(142 70% 45%)", "hsl(38 90% 55%)", "hsl(260 70% 60%)", "hsl(0 80% 55%)", "hsl(200 80% 55%)"];

export default function PortfolioRisk() {
  const { data: risk, isLoading } = useGetPortfolioRisk({
    query: { queryKey: getGetPortfolioRiskQueryKey() },
  });

  if (isLoading) {
    return (
      <div className="p-6 space-y-4">
        <div className="h-8 bg-muted rounded w-40 animate-pulse" />
        <div className="grid grid-cols-4 gap-3">
          {[...Array(4)].map((_, i) => <div key={i} className="h-24 bg-card border border-card-border rounded-xl animate-pulse" />)}
        </div>
      </div>
    );
  }

  if (!risk) return <div className="p-6 text-muted-foreground">No risk data available</div>;

  const pieData = risk.positionSizes.map((p) => ({ name: p.symbol, value: p.weight }));

  function riskColor(v: number, thresholds: [number, number]) {
    if (v <= thresholds[0]) return "text-emerald-400";
    if (v <= thresholds[1]) return "text-amber-400";
    return "text-red-400";
  }

  const sharpeColor = risk.sharpeRatio >= 1 ? "text-emerald-400" : risk.sharpeRatio >= 0 ? "text-amber-400" : "text-red-400";

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Risk Analysis</h1>
        <p className="text-muted-foreground text-sm mt-0.5">Portfolio risk metrics and position sizing</p>
      </div>

      {/* Risk Metrics */}
      <div className="grid grid-cols-4 gap-3">
        <RiskCard
          icon={<Shield className="w-4 h-4" />}
          label="VaR (95%)"
          value={`Rp ${formatNumber(risk.valueAtRisk95)}`}
          sub="Daily max loss at 95% confidence"
          valueClass="text-amber-400"
        />
        <RiskCard
          icon={<AlertTriangle className="w-4 h-4" />}
          label="VaR (99%)"
          value={`Rp ${formatNumber(risk.valueAtRisk99)}`}
          sub="Daily max loss at 99% confidence"
          valueClass="text-red-400"
        />
        <RiskCard
          icon={<Activity className="w-4 h-4" />}
          label="Sharpe Ratio"
          value={risk.sharpeRatio.toFixed(2)}
          sub={risk.sharpeRatio >= 1 ? "Good risk-adjusted return" : risk.sharpeRatio >= 0 ? "Moderate" : "Poor"}
          valueClass={sharpeColor}
        />
        <RiskCard
          icon={<TrendingDown className="w-4 h-4" />}
          label="Max Drawdown"
          value={`${risk.maxDrawdown.toFixed(2)}%`}
          sub="Largest peak-to-trough loss"
          valueClass={riskColor(risk.maxDrawdown, [10, 20])}
        />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <RiskCard icon={<Info className="w-4 h-4" />} label="Beta" value={risk.beta.toFixed(2)} sub="Market sensitivity (1 = market)" valueClass="text-foreground" />
        <RiskCard icon={<Activity className="w-4 h-4" />} label="Volatility" value={`${risk.volatility.toFixed(2)}%`} sub="Portfolio return std deviation" valueClass={riskColor(risk.volatility, [15, 30])} />
        <RiskCard icon={<Shield className="w-4 h-4" />} label="Diversification" value={`${risk.diversificationScore}/100`} sub={risk.diversificationScore >= 70 ? "Well diversified" : risk.diversificationScore >= 40 ? "Moderate" : "Concentrated"} valueClass={riskColor(100 - risk.diversificationScore, [30, 60])} />
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Pie Chart */}
        {pieData.length > 0 && (
          <div className="bg-card border border-card-border rounded-xl p-5">
            <h2 className="text-sm font-semibold mb-4">Portfolio Allocation</h2>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={2} dataKey="value">
                  {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip
                  contentStyle={{ background: "hsl(220 16% 10%)", border: "1px solid hsl(220 14% 18%)", borderRadius: 8, fontSize: 11 }}
                  formatter={(v: number) => [`${v.toFixed(1)}%`, "Weight"]}
                />
                <Legend formatter={(v) => <span style={{ fontSize: 11, color: "hsl(214 14% 55%)" }}>{v}</span>} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Position Sizing */}
        <div className="bg-card border border-card-border rounded-xl p-5">
          <h2 className="text-sm font-semibold mb-4">Position Sizing</h2>
          <div className="space-y-2.5">
            {risk.positionSizes.map((pos, i) => (
              <div key={pos.symbol} className="space-y-1" data-testid={`position-${pos.symbol}`}>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium">{pos.symbol}</span>
                  <span className="text-muted-foreground tabular-nums">{pos.weight.toFixed(1)}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                  <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(pos.weight, 100)}%`, backgroundColor: COLORS[i % COLORS.length] }} />
                </div>
                <div className="text-xs text-muted-foreground">{pos.recommendation}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Risk Interpretation */}
      <div className="bg-card border border-card-border rounded-xl p-5">
        <h2 className="text-sm font-semibold mb-3">Risk Interpretation</h2>
        <div className="space-y-2 text-sm text-muted-foreground">
          <p><span className="text-foreground font-medium">Value at Risk (VaR)</span> — The maximum loss you can expect with 95% / 99% confidence on any given day. This is calculated using historical volatility.</p>
          <p><span className="text-foreground font-medium">Sharpe Ratio</span> — Measures return per unit of risk. Above 1.0 is good; above 2.0 is excellent. Below 0 means risk-free assets outperform.</p>
          <p><span className="text-foreground font-medium">Beta</span> — Measures sensitivity to IHSG movements. Beta &gt; 1 means your portfolio moves more than the market; &lt; 1 is more stable.</p>
          <p><span className="text-foreground font-medium">Diversification Score</span> — Based on the Herfindahl-Hirschman Index (HHI). Higher = more diversified = lower concentration risk.</p>
        </div>
      </div>
    </div>
  );
}

function RiskCard({ icon, label, value, sub, valueClass }: { icon: React.ReactNode; label: string; value: string; sub: string; valueClass: string }) {
  return (
    <div className="bg-card border border-card-border rounded-xl p-4">
      <div className="flex items-center gap-2 mb-2 text-muted-foreground">
        {icon}
        <span className="text-xs font-medium">{label}</span>
      </div>
      <div className={`text-2xl font-bold tabular-nums ${valueClass}`}>{value}</div>
      <div className="text-xs text-muted-foreground mt-1">{sub}</div>
    </div>
  );
}
