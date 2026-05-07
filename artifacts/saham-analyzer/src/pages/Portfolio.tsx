import { useState } from "react";
import {
  useGetPortfolioHoldings,
  useGetPortfolioSummary,
  useCreateHolding,
  useUpdateHolding,
  useDeleteHolding,
  getGetPortfolioHoldingsQueryKey,
  getGetPortfolioSummaryQueryKey,
} from "@workspace/api-client-react";
import { StockChange, formatNumber } from "@/components/StockChange";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, Edit2, TrendingUp, TrendingDown, DollarSign } from "lucide-react";
import { Link } from "wouter";

const holdingSchema = z.object({
  symbol: z.string().min(1, "Symbol required").max(10),
  name: z.string().min(1, "Name required"),
  lots: z.coerce.number().int().min(1, "At least 1 lot"),
  avgBuyPrice: z.coerce.number().min(1, "Price must be positive"),
  notes: z.string().optional(),
});
type HoldingForm = z.infer<typeof holdingSchema>;

export default function Portfolio() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [addOpen, setAddOpen] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);

  const { data: summary, isLoading } = useGetPortfolioSummary({
    query: { queryKey: getGetPortfolioSummaryQueryKey() },
  });

  const createHolding = useCreateHolding();
  const updateHolding = useUpdateHolding();
  const deleteHolding = useDeleteHolding();

  const form = useForm<HoldingForm>({ resolver: zodResolver(holdingSchema), defaultValues: { symbol: "", name: "", lots: 1, avgBuyPrice: 0, notes: "" } });

  function openEdit(h: any) {
    setEditId(h.id);
    form.reset({ symbol: h.symbol, name: h.name, lots: h.lots, avgBuyPrice: h.avgBuyPrice, notes: h.notes ?? "" });
    setAddOpen(true);
  }

  function onSubmit(data: HoldingForm) {
    const invalidate = () => {
      qc.invalidateQueries({ queryKey: getGetPortfolioHoldingsQueryKey() });
      qc.invalidateQueries({ queryKey: getGetPortfolioSummaryQueryKey() });
    };

    if (editId) {
      updateHolding.mutate({ id: editId, data: { lots: data.lots, avgBuyPrice: data.avgBuyPrice, notes: data.notes } }, {
        onSuccess: () => { invalidate(); setAddOpen(false); setEditId(null); form.reset(); toast({ title: "Holding updated" }); },
      });
    } else {
      createHolding.mutate({ data }, {
        onSuccess: () => { invalidate(); setAddOpen(false); form.reset(); toast({ title: "Holding added" }); },
      });
    }
  }

  function onDelete(id: number, symbol: string) {
    deleteHolding.mutate({ id }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetPortfolioHoldingsQueryKey() });
        qc.invalidateQueries({ queryKey: getGetPortfolioSummaryQueryKey() });
        toast({ title: `${symbol} removed` });
      },
    });
  }

  const pnlPositive = (summary?.totalUnrealizedPnl ?? 0) >= 0;

  return (
    <div className="p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Portfolio</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Track your IDX holdings</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href="/portfolio/risk">
            <Button variant="outline" size="sm">Risk Analysis</Button>
          </Link>
          <Dialog open={addOpen} onOpenChange={(o) => { setAddOpen(o); if (!o) { setEditId(null); form.reset(); } }}>
            <DialogTrigger asChild>
              <Button size="sm" data-testid="btn-add-holding">
                <Plus className="w-4 h-4 mr-1.5" /> Add Holding
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-card border-card-border">
              <DialogHeader>
                <DialogTitle>{editId ? "Edit Holding" : "Add Holding"}</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-2">
                  {!editId && (
                    <div className="grid grid-cols-2 gap-3">
                      <FormField control={form.control} name="symbol" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Symbol</FormLabel>
                          <FormControl><Input placeholder="BBCA" {...field} data-testid="input-symbol" /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                      <FormField control={form.control} name="name" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Company Name</FormLabel>
                          <FormControl><Input placeholder="Bank Central Asia" {...field} data-testid="input-name" /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-3">
                    <FormField control={form.control} name="lots" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Lots</FormLabel>
                        <FormControl><Input type="number" min={1} {...field} data-testid="input-lots" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="avgBuyPrice" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Avg Buy Price (IDR)</FormLabel>
                        <FormControl><Input type="number" min={1} {...field} data-testid="input-price" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                  <FormField control={form.control} name="notes" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes (optional)</FormLabel>
                      <FormControl><Input placeholder="Strategy notes..." {...field} data-testid="input-notes" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <Button type="submit" className="w-full" disabled={createHolding.isPending || updateHolding.isPending} data-testid="btn-submit-holding">
                    {editId ? "Update" : "Add"} Holding
                  </Button>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Summary Cards */}
      {!isLoading && summary && (
        <div className="grid grid-cols-4 gap-3">
          <SummaryCard label="Portfolio Value" value={`Rp ${formatNumber(summary.totalValue)}`} />
          <SummaryCard label="Total Cost" value={`Rp ${formatNumber(summary.totalCost)}`} />
          <SummaryCard
            label="Unrealized P&L"
            value={`${pnlPositive ? "+" : ""}Rp ${formatNumber(Math.abs(summary.totalUnrealizedPnl))}`}
            subValue={`${pnlPositive ? "+" : ""}${summary.totalUnrealizedPnlPercent.toFixed(2)}%`}
            positive={pnlPositive}
          />
          <SummaryCard label="Positions" value={String(summary.holdings.length)} subValue="stocks" />
        </div>
      )}

      {/* Holdings Table */}
      <div className="bg-card border border-card-border rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-card-border flex items-center justify-between">
          <h2 className="text-sm font-semibold">Holdings</h2>
          <span className="text-xs text-muted-foreground">{summary?.holdings.length ?? 0} positions</span>
        </div>
        {isLoading ? (
          <div className="divide-y divide-border">
            {[...Array(3)].map((_, i) => <HoldingSkeleton key={i} />)}
          </div>
        ) : summary?.holdings.length === 0 ? (
          <div className="py-16 text-center text-muted-foreground">
            <DollarSign className="w-8 h-8 mx-auto mb-3 opacity-30" />
            <p className="text-sm">No holdings yet. Add your first position.</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {summary?.holdings.map((h) => (
              <div key={h.id} className="flex items-center gap-4 px-5 py-4 hover:bg-muted/30 transition-colors" data-testid={`holding-${h.symbol}`}>
                <Link href={`/stocks/${h.symbol}`} className="flex-1 grid grid-cols-6 gap-4 items-center cursor-pointer">
                  <div className="col-span-2">
                    <div className="font-semibold text-sm">{h.symbol}</div>
                    <div className="text-xs text-muted-foreground truncate">{h.name}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-muted-foreground">Lots</div>
                    <div className="text-sm font-medium">{h.lots}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-muted-foreground">Avg Buy</div>
                    <div className="text-sm font-medium tabular-nums">{h.avgBuyPrice.toLocaleString("id-ID")}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-muted-foreground">Current</div>
                    <div className="text-sm font-medium tabular-nums">{h.currentPrice?.toLocaleString("id-ID") ?? "—"}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-muted-foreground">P&L</div>
                    <StockChange value={h.unrealizedPnlPercent} className="text-sm" />
                  </div>
                </Link>
                <div className="flex items-center gap-1.5 ml-2 flex-shrink-0">
                  <button onClick={() => openEdit(h)} className="p-1.5 rounded hover:bg-muted transition-colors text-muted-foreground hover:text-foreground" data-testid={`btn-edit-${h.symbol}`}>
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => onDelete(h.id, h.symbol)} className="p-1.5 rounded hover:bg-red-500/15 transition-colors text-muted-foreground hover:text-red-400" data-testid={`btn-delete-${h.symbol}`}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Top/Worst Performers */}
      {summary?.topPerformer && summary?.worstPerformer && (
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-card border border-card-border rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              <span className="text-sm font-semibold text-emerald-400">Top Performer</span>
            </div>
            <div className="font-bold">{summary.topPerformer.symbol}</div>
            <StockChange value={summary.topPerformer.unrealizedPnlPercent} className="text-sm mt-0.5" />
          </div>
          <div className="bg-card border border-card-border rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <TrendingDown className="w-4 h-4 text-red-400" />
              <span className="text-sm font-semibold text-red-400">Worst Performer</span>
            </div>
            <div className="font-bold">{summary.worstPerformer.symbol}</div>
            <StockChange value={summary.worstPerformer.unrealizedPnlPercent} className="text-sm mt-0.5" />
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({ label, value, subValue, positive }: { label: string; value: string; subValue?: string; positive?: boolean }) {
  return (
    <div className="bg-card border border-card-border rounded-xl p-4">
      <div className="text-xs text-muted-foreground mb-2">{label}</div>
      <div className={`text-xl font-bold tabular-nums ${positive === true ? "text-emerald-400" : positive === false ? "text-red-400" : ""}`}>{value}</div>
      {subValue && <div className={`text-xs mt-0.5 ${positive === true ? "text-emerald-400" : positive === false ? "text-red-400" : "text-muted-foreground"}`}>{subValue}</div>}
    </div>
  );
}

function HoldingSkeleton() {
  return (
    <div className="flex items-center gap-4 px-5 py-4 animate-pulse">
      <div className="flex-1 grid grid-cols-6 gap-4">
        {[...Array(6)].map((_, i) => <div key={i} className="h-8 bg-muted rounded" />)}
      </div>
    </div>
  );
}
