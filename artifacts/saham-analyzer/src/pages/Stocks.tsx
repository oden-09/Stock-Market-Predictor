import { useState } from "react";
import { useSearchStocks, useGetStockQuote, getGetStockQuoteQueryKey } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Search, TrendingUp } from "lucide-react";
import { Input } from "@/components/ui/input";
import { StockChange } from "@/components/StockChange";

const POPULAR = [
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

function PopularStockCard({ symbol, name }: { symbol: string; name: string }) {
  const { data: quote } = useGetStockQuote(symbol, {
    query: { queryKey: getGetStockQuoteQueryKey(symbol) },
  });

  return (
    <Link href={`/stocks/${symbol}`}>
      <div className="bg-card border border-card-border rounded-xl p-4 hover:border-primary/30 transition-all cursor-pointer group" data-testid={`stock-card-${symbol}`}>
        <div className="flex items-start justify-between mb-2">
          <div>
            <div className="font-bold text-base">{symbol}</div>
            <div className="text-xs text-muted-foreground leading-tight mt-0.5">{name}</div>
          </div>
          <TrendingUp className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
        </div>
        {quote ? (
          <>
            <div className="text-xl font-bold tabular-nums mt-3">
              {quote.price.toLocaleString("id-ID")}
            </div>
            <StockChange value={quote.changePercent} className="text-sm mt-1" />
          </>
        ) : (
          <div className="mt-3 space-y-1">
            <div className="h-6 bg-muted rounded animate-pulse w-24" />
            <div className="h-4 bg-muted rounded animate-pulse w-16" />
          </div>
        )}
      </div>
    </Link>
  );
}

export default function Stocks() {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  const { data: searchResults, isLoading: searching } = useSearchStocks(
    { q: debouncedQuery },
    { query: { enabled: debouncedQuery.length >= 2 } }
  );

  function handleSearch(v: string) {
    setQuery(v);
    clearTimeout((window as any).__stockSearchTimer);
    (window as any).__stockSearchTimer = setTimeout(() => setDebouncedQuery(v), 400);
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Stock Screener</h1>
        <p className="text-muted-foreground text-sm mt-0.5">Search and discover IDX stocks</p>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          className="pl-9 h-11 bg-card border-card-border"
          placeholder="Search by symbol or company name..."
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
          data-testid="input-stock-search"
        />
      </div>

      {debouncedQuery.length >= 2 ? (
        <div className="bg-card border border-card-border rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-card-border text-xs font-medium text-muted-foreground">
            Search results for "{debouncedQuery}"
          </div>
          {searching ? (
            <div className="divide-y divide-border">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="flex items-center justify-between px-4 py-3 animate-pulse">
                  <div className="space-y-1">
                    <div className="h-4 bg-muted rounded w-12" />
                    <div className="h-3 bg-muted rounded w-32" />
                  </div>
                  <div className="h-4 bg-muted rounded w-16" />
                </div>
              ))}
            </div>
          ) : searchResults && searchResults.length > 0 ? (
            <div className="divide-y divide-border">
              {searchResults.map((result) => (
                <Link href={`/stocks/${result.symbol}`} key={result.symbol}>
                  <div className="flex items-center justify-between px-4 py-3 hover:bg-muted/50 cursor-pointer transition-colors" data-testid={`search-result-${result.symbol}`}>
                    <div>
                      <div className="font-semibold text-sm">{result.symbol}</div>
                      <div className="text-xs text-muted-foreground">{result.name}</div>
                    </div>
                    <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded">{result.type}</span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="px-4 py-8 text-center text-muted-foreground text-sm">
              No stocks found matching "{debouncedQuery}"
            </div>
          )}
        </div>
      ) : (
        <>
          <div>
            <h2 className="text-sm font-semibold text-muted-foreground mb-3 uppercase tracking-wider">Popular IDX Stocks</h2>
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
              {POPULAR.map((s) => (
                <PopularStockCard key={s.symbol} symbol={s.symbol} name={s.name} />
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
