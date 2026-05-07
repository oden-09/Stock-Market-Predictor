# SahamAI

Indonesian stock market analysis platform for IDX (Bursa Efek Indonesia) retail investors. Provides real-time stock data, technical analysis, AI-powered analysis, portfolio management, and risk metrics.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/saham-analyzer run dev` — run the frontend (port varies)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec exec orval --config ./orval.config.ts` — regenerate API hooks and Zod schemas from the OpenAPI spec (then manually rewrite lib/api-zod/src/index.ts)
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Required env: `SESSION_SECRET` — session secret
- Required env: `AI_INTEGRATIONS_OPENAI_BASE_URL` + `AI_INTEGRATIONS_OPENAI_API_KEY` — OpenAI via Replit integration

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 18 + Vite 7 + Tailwind CSS v4 + shadcn/ui + Recharts + Wouter
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Data: yahoo-finance2 v3 (IDX stocks use `.JK` suffix, e.g. BBCA → BBCA.JK)
- Technical indicators: technicalindicators package (SMA, EMA, RSI, MACD, Bollinger Bands)
- AI: OpenAI via Replit AI Integrations (`@workspace/integrations-openai-ai-server`)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for API contract)
- `lib/api-client-react/src/generated/` — Generated React Query hooks (from orval)
- `lib/api-zod/src/generated/` — Generated Zod schemas (from orval)
- `lib/db/src/schema/` — Drizzle DB schema (holdings.ts, watchlist.ts)
- `artifacts/api-server/src/routes/` — Express routes (market, stocks, portfolio, watchlist, ai)
- `artifacts/api-server/src/lib/` — stockService.ts (Yahoo Finance), indicators.ts (technical analysis)
- `artifacts/saham-analyzer/src/pages/` — All frontend pages

## Architecture decisions

- Contract-first: OpenAPI spec → orval codegen → typed hooks used in frontend
- Yahoo Finance as data source: No official IDX API; all IDX symbols use `.JK` suffix. Index symbols like `^JKSE` pass through without modification.
- yahoo-finance2 v3 requires instantiation: `const yahooFinance = new YahooFinance()` (default import)
- Indonesian lot system: 1 lot = 100 shares; cost basis = avgBuyPrice × lots × 100
- Dark mode only via `class="dark"` on `<html>` element (Tailwind v4 — `@apply dark` is not valid)
- Risk metrics (VaR, Sharpe) computed server-side from portfolio holdings + live quotes

## Product

- **Dashboard**: IHSG/LQ45 real-time indices, sector performance heatmap, top gainers/losers, watchlist quick view
- **Stock Screener**: Search IDX stocks by symbol or company name; browse popular large-caps with live quotes
- **Stock Detail**: Candlestick/bar price chart with SMA20/SMA50/EMA20 overlays, RSI chart, MACD histogram, Bollinger Bands, technical signal badges, prediction targets
- **Portfolio**: Add/edit/delete holdings (by lots + avg buy price), unrealized P&L, top/worst performer
- **Portfolio Risk**: VaR (95%/99%), Sharpe ratio, beta, max drawdown, volatility, diversification score, position sizing pie chart
- **Watchlist**: Add/remove stocks, see live prices and % changes
- **AI Analysis**: Enter any IDX symbol → GPT-powered analysis with recommendation, key points, risks, target price, stop-loss, time horizon

## User preferences

- No emojis in UI
- Dark mode by default
- Dense but breathable layout — Bloomberg-terminal aesthetic

## Gotchas

- yahoo-finance2 v3: must use `import YahooFinance from "yahoo-finance2"` (default import, then `new YahooFinance()`)
- Index symbols (`^JKSE`, `^JKLQ45`) must NOT have `.JK` appended — check `startsWith("^")` in `toJKSymbol()`
- Orval codegen: run `pnpm --filter @workspace/api-spec exec orval --config ./orval.config.ts` directly to bypass the failing typecheck:libs step (the integrations lib has TS errors unrelated to codegen)
- Tailwind v4: `@apply dark` is invalid — set dark class on `<html>` element in index.html instead
- API routes must include the full path prefix (e.g., `/api/portfolio/holdings`) because the proxy does NOT rewrite paths

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
