import { useState } from "react";
import {
  useGetWatchlist,
  useAddToWatchlist,
  useRemoveFromWatchlist,
  getGetWatchlistQueryKey,
} from "@workspace/api-client-react";
import { StockChange } from "@/components/StockChange";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link } from "wouter";
import { Star, Plus, Trash2, Search } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const POPULAR_SUGGESTIONS = [
  { symbol: "BBCA", name: "Bank Central Asia Tbk" },
  { symbol: "BBRI", name: "Bank Rakyat Indonesia Tbk" },
  { symbol: "TLKM", name: "Telekomunikasi Indonesia Tbk" },
  { symbol: "ASII", name: "Astra International Tbk" },
  { symbol: "BMRI", name: "Bank Mandiri Tbk" },
  { symbol: "GOTO", name: "GoTo Gojek Tokopedia Tbk" },
];

export default function Watchlist() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [symbol, setSymbol] = useState("");
  const [name, setName] = useState("");

  const { data: watchlist, isLoading } = useGetWatchlist({
    query: { queryKey: getGetWatchlistQueryKey() },
  });

  const addToWatchlist = useAddToWatchlist();
  const removeFromWatchlist = useRemoveFromWatchlist();

  function invalidate() {
    qc.invalidateQueries({ queryKey: getGetWatchlistQueryKey() });
  }

  function handleAdd() {
    if (!symbol.trim()) return;
    addToWatchlist.mutate(
      { data: { symbol: symbol.toUpperCase().trim(), name: name.trim() || symbol.toUpperCase().trim() } },
      {
        onSuccess: () => { invalidate(); setSymbol(""); setName(""); toast({ title: `${symbol.toUpperCase()} added to watchlist` }); },
        onError: () => toast({ title: "Already in watchlist", variant: "destructive" }),
      }
    );
  }

  function handleRemove(sym: string) {
    removeFromWatchlist.mutate({ symbol: sym }, {
      onSuccess: () => { invalidate(); toast({ title: `${sym} removed` }); },
    });
  }

  function addSuggestion(s: { symbol: string; name: string }) {
    addToWatchlist.mutate({ data: s }, {
      onSuccess: () => { invalidate(); toast({ title: `${s.symbol} added to watchlist` }); },
    });
  }

  const watchedSymbols = new Set(watchlist?.map((w) => w.symbol) ?? []);

  return (
    <div className="p-6 space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Watchlist</h1>
        <p className="text-muted-foreground text-sm mt-0.5">Monitor stocks you are tracking</p>
      </div>

      {/* Add Form */}
      <div className="bg-card border border-card-border rounded-xl p-5">
        <h2 className="text-sm font-semibold mb-3">Add to Watchlist</h2>
        <div className="flex gap-2">
          <Input
            placeholder="Symbol (e.g. BBCA)"
            value={symbol}
            onChange={(e) => setSymbol(e.target.value.toUpperCase())}
            className="flex-1"
            data-testid="input-watchlist-symbol"
          />
          <Input
            placeholder="Company name (optional)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="flex-1"
            data-testid="input-watchlist-name"
          />
          <Button onClick={handleAdd} disabled={!symbol.trim() || addToWatchlist.isPending} data-testid="btn-add-watchlist">
            <Plus className="w-4 h-4 mr-1.5" /> Add
          </Button>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <span className="text-xs text-muted-foreground">Quick add:</span>
          {POPULAR_SUGGESTIONS.filter((s) => !watchedSymbols.has(s.symbol)).slice(0, 4).map((s) => (
            <button
              key={s.symbol}
              onClick={() => addSuggestion(s)}
              className="text-xs px-2 py-1 rounded bg-muted hover:bg-muted/80 transition-colors font-medium"
              data-testid={`quick-add-${s.symbol}`}
            >
              + {s.symbol}
            </button>
          ))}
        </div>
      </div>

      {/* Watchlist Table */}
      <div className="bg-card border border-card-border rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-card-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Star className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-semibold">Watching</h2>
          </div>
          <span className="text-xs text-muted-foreground">{watchlist?.length ?? 0} stocks</span>
        </div>

        {isLoading ? (
          <div className="divide-y divide-border">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="flex items-center justify-between px-5 py-4 animate-pulse">
                <div className="space-y-1">
                  <div className="h-4 bg-muted rounded w-16" />
                  <div className="h-3 bg-muted rounded w-32" />
                </div>
                <div className="h-4 bg-muted rounded w-20" />
              </div>
            ))}
          </div>
        ) : watchlist?.length === 0 ? (
          <div className="py-16 text-center text-muted-foreground">
            <Star className="w-8 h-8 mx-auto mb-3 opacity-30" />
            <p className="text-sm">Your watchlist is empty. Add stocks to monitor.</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {watchlist?.map((item) => (
              <div key={item.symbol} className="flex items-center justify-between px-5 py-4 hover:bg-muted/20 transition-colors" data-testid={`watchlist-${item.symbol}`}>
                <Link href={`/stocks/${item.symbol}`} className="flex-1 flex items-center gap-4 cursor-pointer">
                  <div className="w-32">
                    <div className="font-semibold text-sm">{item.symbol}</div>
                    <div className="text-xs text-muted-foreground truncate">{item.name}</div>
                  </div>
                  <div className="text-sm font-medium tabular-nums">
                    {item.price?.toLocaleString("id-ID") ?? "—"}
                  </div>
                  <StockChange value={item.changePercent} />
                  <div className="text-xs text-muted-foreground">
                    {item.change != null ? `${item.change > 0 ? "+" : ""}${item.change.toFixed(0)}` : ""}
                  </div>
                </Link>
                <div className="flex items-center gap-2 ml-4">
                  <Link href={`/stocks/${item.symbol}`}>
                    <Button variant="ghost" size="sm" className="text-xs">View</Button>
                  </Link>
                  <button
                    onClick={() => handleRemove(item.symbol)}
                    className="p-1.5 rounded hover:bg-red-500/15 text-muted-foreground hover:text-red-400 transition-colors"
                    data-testid={`btn-remove-${item.symbol}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
