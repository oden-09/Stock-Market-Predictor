import { Switch, Route, Router as WouterRouter, Link, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/Dashboard";
import Stocks from "@/pages/Stocks";
import StockDetail from "@/pages/StockDetail";
import Portfolio from "@/pages/Portfolio";
import PortfolioRisk from "@/pages/PortfolioRisk";
import Watchlist from "@/pages/Watchlist";
import AIAnalysis from "@/pages/AIAnalysis";
import AICoach from "@/pages/AICoach";
import {
  LayoutDashboard,
  TrendingUp,
  Briefcase,
  Shield,
  Star,
  Brain,
  BarChart2,
  GraduationCap,
} from "lucide-react";
import { cn } from "@/lib/utils";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30000, retry: 1 },
  },
});

const navItems = [
  { path: "/", label: "Dashboard", icon: LayoutDashboard },
  { path: "/stocks", label: "Screener", icon: TrendingUp },
  { path: "/portfolio", label: "Portfolio", icon: Briefcase },
  { path: "/portfolio/risk", label: "Risk", icon: Shield },
  { path: "/watchlist", label: "Watchlist", icon: Star },
  { path: "/ai-analysis", label: "AI Analysis", icon: Brain },
  { path: "/ai-coach", label: "AI Coach", icon: GraduationCap },
];

function Sidebar() {
  const [location] = useLocation();

  return (
    <aside className="fixed left-0 top-0 h-full w-56 bg-sidebar border-r border-sidebar-border flex flex-col z-50">
      <div className="flex items-center gap-2.5 px-5 py-5 border-b border-sidebar-border">
        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
          <BarChart2 className="w-4 h-4 text-primary-foreground" />
        </div>
        <div>
          <div className="font-bold text-sm text-foreground tracking-tight">SahamAI</div>
          <div className="text-xs text-muted-foreground">IDX Analysis</div>
        </div>
      </div>

      <nav className="flex-1 px-2 py-4 space-y-0.5">
        {navItems.map(({ path, label, icon: Icon }) => {
          const active = path === "/" ? location === "/" : location.startsWith(path);
          return (
            <Link key={path} href={path}>
              <div
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all cursor-pointer",
                  active
                    ? "bg-primary/15 text-primary"
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-foreground"
                )}
                data-testid={`nav-${label.toLowerCase()}`}
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                {label}
              </div>
            </Link>
          );
        })}
      </nav>

      <div className="px-4 py-4 border-t border-sidebar-border">
        <div className="text-xs text-muted-foreground">
          <div className="font-medium text-foreground/60 mb-1">Data Source</div>
          <div>Yahoo Finance (IDX)</div>
          <div className="mt-1 text-[10px]">Updates ~15 min delay</div>
        </div>
      </div>
    </aside>
  );
}

function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="ml-56 flex-1 min-h-screen overflow-auto">
        {children}
      </main>
    </div>
  );
}

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/stocks" component={Stocks} />
        <Route path="/stocks/:symbol" component={StockDetail} />
        <Route path="/portfolio" component={Portfolio} />
        <Route path="/portfolio/risk" component={PortfolioRisk} />
        <Route path="/watchlist" component={Watchlist} />
        <Route path="/ai-analysis" component={AIAnalysis} />
        <Route path="/ai-coach" component={AICoach} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
