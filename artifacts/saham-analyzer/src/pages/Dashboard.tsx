import { useGetMarketOverview, useGetMarketMovers, useGetWatchlist } from "@workspace/api-client-react";
import { StockChange, formatNumber } from "@/components/StockChange";
import { Link } from "wouter";
import { TrendingUp, TrendingDown, RefreshCw, Clock } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";

export default function Dashboard() {
  const { data: overview, isLoading: overviewLoading } = useGetMarketOverview();
  const { data: movers, isLoading: moversLoading } = useGetMarketMovers();
  const { data: watchlist } = useGetWatchlist();

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Market Overview</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Indonesian Stock Exchange (IDX)</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Clock className="w-3.5 h-3.5" />
          <span>~15 min delay</span>
        </div>
      </div>

      {/* Index Cards */}
      <div className="grid grid-cols-2 gap-4">
        {overviewLoading ? (
          <>
            <IndexCardSkeleton />
            <IndexCardSkeleton />
          </>
        ) : (
          <>
            {overview?.ihsg && (
              <div className="bg-card border border-card-border rounded-xl p-5" data-testid="card-ihsg">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium text-muted-foreground">IHSG</span>
                  <span className="text-xs text-muted-foreground">Composite Index</span>
                </div>
                <div className="text-3xl font-bold tabular-nums mb-2">
                  {overview.ihsg.value.toLocaleString("id-ID")}
                </div>
                <div className="flex items-center gap-3">
                  <StockChange value={overview.ihsg.changePercent} />
                  <span className="text-sm text-muted-foreground tabular-nums">
                    {overview.ihsg.change > 0 ? "+" : ""}{overview.ihsg.change.toFixed(2)}
                  </span>
                </div>
                {overview.ihsg.volume && (
                  <div className="mt-2 text-xs text-muted-foreground">
                    Vol: {formatNumber(overview.ihsg.volume)}
                  </div>
                )}
              </div>
            )}
            {overview?.lq45 && (
              <div className="bg-card border border-card-border rounded-xl p-5" data-testid="card-lq45">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium text-muted-foreground">LQ45</span>
                  <span className="text-xs text-muted-foreground">Blue Chip Index</span>
                </div>
                <div className="text-3xl font-bold tabular-nums mb-2">
                  {overview.lq45.value.toLocaleString("id-ID")}
                </div>
                <div className="flex items-center gap-3">
                  <StockChange value={overview.lq45.changePercent} />
                  <span className="text-sm text-muted-foreground tabular-nums">
                    {overview.lq45.change > 0 ? "+" : ""}{overview.lq45.change.toFixed(2)}
                  </span>
                </div>
                {overview.lq45.volume && (
                  <div className="mt-2 text-xs text-muted-foreground">
                    Vol: {formatNumber(overview.lq45.volume)}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Sector Heatmap */}
      {overview?.sectors && overview.sectors.length > 0 && (
        <div className="bg-card border border-card-border rounded-xl p-5">
          <h2 className="text-sm font-semibold mb-4">Sector Performance</h2>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={overview.sectors} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: "hsl(214 14% 55%)" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: "hsl(214 14% 55%)" }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v.toFixed(1)}%`} />
              <Tooltip
                contentStyle={{ background: "hsl(220 16% 10%)", border: "1px solid hsl(220 14% 18%)", borderRadius: 8, fontSize: 12 }}
                formatter={(v: number) => [`${v.toFixed(2)}%`, "Change"]}
              />
              <Bar dataKey="changePercent" radius={[3, 3, 0, 0]}>
                {overview.sectors.map((entry, i) => (
                  <Cell key={i} fill={entry.changePercent >= 0 ? "hsl(142 70% 45%)" : "hsl(0 80% 55%)"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        {/* Top Gainers */}
        <div className="bg-card border border-card-border rounded-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            <h2 className="text-sm font-semibold">Top Gainers</h2>
          </div>
          {moversLoading ? (
            <div className="space-y-3">{[...Array(4)].map((_, i) => <MoverSkeleton key={i} />)}</div>
          ) : (
            <div className="space-y-1">
              {movers?.gainers?.map((s) => (
                <Link href={`/stocks/${s.symbol}`} key={s.symbol}>
                  <div className="flex items-center justify-between py-2 px-2 rounded-lg hover:bg-muted/50 cursor-pointer transition-colors" data-testid={`mover-gain-${s.symbol}`}>
                    <div>
                      <div className="font-semibold text-sm">{s.symbol}</div>
                      <div className="text-xs text-muted-foreground truncate max-w-[120px]">{s.name}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium tabular-nums">{s.price.toLocaleString("id-ID")}</div>
                      <StockChange value={s.changePercent} className="text-xs" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Top Losers */}
        <div className="bg-card border border-card-border rounded-xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <TrendingDown className="w-4 h-4 text-red-400" />
            <h2 className="text-sm font-semibold">Top Losers</h2>
          </div>
          {moversLoading ? (
            <div className="space-y-3">{[...Array(4)].map((_, i) => <MoverSkeleton key={i} />)}</div>
          ) : (
            <div className="space-y-1">
              {movers?.losers?.map((s) => (
                <Link href={`/stocks/${s.symbol}`} key={s.symbol}>
                  <div className="flex items-center justify-between py-2 px-2 rounded-lg hover:bg-muted/50 cursor-pointer transition-colors" data-testid={`mover-loss-${s.symbol}`}>
                    <div>
                      <div className="font-semibold text-sm">{s.symbol}</div>
                      <div className="text-xs text-muted-foreground truncate max-w-[120px]">{s.name}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium tabular-nums">{s.price.toLocaleString("id-ID")}</div>
                      <StockChange value={s.changePercent} className="text-xs" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Watchlist quick view */}
      {watchlist && watchlist.length > 0 && (
        <div className="bg-card border border-card-border rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold">Watchlist</h2>
            <Link href="/watchlist" className="text-xs text-primary hover:underline">View all</Link>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {watchlist.slice(0, 6).map((item) => (
              <Link href={`/stocks/${item.symbol}`} key={item.symbol}>
                <div className="flex items-center justify-between py-2 px-3 rounded-lg bg-muted/30 hover:bg-muted/60 cursor-pointer transition-colors" data-testid={`watchlist-quick-${item.symbol}`}>
                  <div>
                    <div className="font-semibold text-xs">{item.symbol}</div>
                    <div className="text-xs text-muted-foreground truncate max-w-[80px]">{item.name}</div>
                  </div>
                  <StockChange value={item.changePercent} className="text-xs" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function IndexCardSkeleton() {
  return (
    <div className="bg-card border border-card-border rounded-xl p-5 animate-pulse">
      <div className="h-4 bg-muted rounded w-16 mb-3" />
      <div className="h-8 bg-muted rounded w-32 mb-2" />
      <div className="h-4 bg-muted rounded w-20" />
    </div>
  );
}

function MoverSkeleton() {
  return (
    <div className="flex items-center justify-between py-2 px-2 animate-pulse">
      <div className="space-y-1">
        <div className="h-3.5 bg-muted rounded w-12" />
        <div className="h-3 bg-muted rounded w-20" />
      </div>
      <div className="h-3.5 bg-muted rounded w-14" />
    </div>
  );
}
