import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

interface StockChangeProps {
  value: number | null | undefined;
  suffix?: string;
  showIcon?: boolean;
  className?: string;
}

export function StockChange({ value, suffix = "%", showIcon = true, className }: StockChangeProps) {
  if (value == null) return <span className="text-muted-foreground">—</span>;

  const isPositive = value > 0;
  const isNegative = value < 0;
  const formatted = `${isPositive ? "+" : ""}${value.toFixed(2)}${suffix}`;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 font-medium tabular-nums",
        isPositive && "text-emerald-400",
        isNegative && "text-red-400",
        !isPositive && !isNegative && "text-muted-foreground",
        className
      )}
    >
      {showIcon && isPositive && <TrendingUp className="w-3.5 h-3.5" />}
      {showIcon && isNegative && <TrendingDown className="w-3.5 h-3.5" />}
      {showIcon && !isPositive && !isNegative && <Minus className="w-3.5 h-3.5" />}
      {formatted}
    </span>
  );
}

export function SignalBadge({ signal, strength }: { signal: string; strength: string }) {
  const colors = {
    BUY: "bg-emerald-500/15 text-emerald-400 border-emerald-500/25",
    SELL: "bg-red-500/15 text-red-400 border-red-500/25",
    NEUTRAL: "bg-amber-500/15 text-amber-400 border-amber-500/25",
    STRONG_BUY: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
    STRONG_SELL: "bg-red-500/20 text-red-300 border-red-500/30",
  };
  const color = colors[signal as keyof typeof colors] ?? "bg-muted text-muted-foreground border-border";
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold border ${color}`}>
      {strength === "STRONG" && <span className="w-1.5 h-1.5 rounded-full bg-current" />}
      {signal.replace("_", " ")}
    </span>
  );
}

export function formatNumber(n: number | null | undefined, decimals = 0): string {
  if (n == null) return "—";
  if (n >= 1e12) return `${(n / 1e12).toFixed(1)}T`;
  if (n >= 1e9) return `${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  return n.toLocaleString("id-ID", { maximumFractionDigits: decimals });
}
