<p align="center"><img src="https://images.unsplash.com/photo-1449824913935-59a10b8d2000?q=80&w=1400&auto=format&fit=crop" width="100%" alt="billforge hero" /></p>

<p align="center"><a href="https://billforge-gamma.vercel.app"><img src="https://img.shields.io/badge/Live%20Demo-Vercel-000000?style=for-the-badge&logo=vercel" alt="Live demo" /></a> <img src="https://img.shields.io/badge/Next.js-15-000000?style=for-the-badge&logo=nextdotjs" alt="Next.js" /> <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" /></p>

# BillForge — Invoicing & usage billing platform

**Live demo:** https://billforge-gamma.vercel.app  
**Demo login:** `demo@billforge.app` / `billforge-demo` (prefilled on the login page; demo data only)

A full-stack billing back office for software businesses: customers, flat / per-seat / metered-usage plans, subscriptions, a usage meter, and invoices with per-customer tax. Built by **Muhammad Ammar Amjad** as a portfolio project.

**Stack:** Next.js 15 + TypeScript + React (frontend + Node API routes) · Python FastAPI (billing service) · PostgreSQL (schema + seed included)

## Demo account

- Email: `demo@billforge.app`
- Password: `billforge-demo`

## What is in the demo

- **Landing + pricing** with live figures computed from the seed data
- **Dashboard** — MRR, ARR, outstanding/overdue, collected this month, usage-revenue chart (Jul–Dec 2026)
- **Customers** — search, add customer, monthly value per customer
- **Products & plans** — flat, per-seat and metered plans; add your own plan
- **Subscriptions** — active / trialing / paused / cancelled lifecycle; pause or cancel and MRR recalculates
- **Usage meter** — record API calls, AI tokens, storage or emails; each event is priced instantly and totals update
- **Invoices** — create an invoice from any subscription (usage plans invoice the latest metered month), line-item detail with subtotal/tax/total, mark paid
- **REST API, twice** — Node API routes in the Next.js app (`/api/*`) mirroring the FastAPI service contract (`services/api/`)

## Demo mode vs production mode (read this)

| | Demo mode (default, zero keys) | Production mode |
|---|---|---|
| Frontend | Next.js on Vercel/Netlify free tier | Same |
| Data | Seeded fictional data; your changes persist in your browser's localStorage | PostgreSQL on Neon/Supabase free tier (`db/schema.sql` + `db/seed.sql`) |
| API | Next.js `/api/*` routes return seed data and price usage events statelessly | FastAPI service (`services/api/`) with `DATABASE_URL` set; swap its in-memory store for SQL queries — the HTTP contract is identical |
| Payments | None. No Stripe keys, no real charges, "mark paid" is a demo action | Add your payment provider's keys as environment variables; never commit them |

The live demo never depends on the FastAPI service being awake, which is why it works on a free frontend deploy alone.

## Run locally

Web app (Node 20+):

```bash
npm install
npm run dev        # http://localhost:3000
```

FastAPI service (Python 3.12):

```bash
cd services/api
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
# Interactive docs: http://localhost:8000/docs
# Health check:     http://localhost:8000/health
```

Try the API:

```bash
curl http://localhost:8000/metrics
curl -X POST http://localhost:8000/usage-events \
  -H "Content-Type: application/json" \
  -d '{"customer_id":"cus_01","meter":"api_calls","quantity":250000}'
# -> priced_at: 1000.0 USD
```

## Free deploy

**Frontend (required, free):**
1. Push this folder to a GitHub repository.
2. Vercel: *Add New → Project → Import* the repo, framework preset **Next.js**, root directory = this folder. No environment variables needed for demo mode. Deploy.
   - Netlify alternative: *Add new site → Import from Git*, build command `npm run build`, publish directory `.next` with the Next.js runtime plugin.
3. The demo is live immediately — seeded data, no keys, no database.

**PostgreSQL (optional, free):** create a Neon or Supabase free project, run `db/schema.sql` then `db/seed.sql` in its SQL editor, and keep the connection string as `DATABASE_URL` for the API service.

**FastAPI service (optional, free):** deploy `services/api/` on Render's free web-service tier (build: `pip install -r requirements.txt`, start: `uvicorn main:app --host 0.0.0.0 --port $PORT`). Free instances sleep when idle; the frontend demo does not depend on it.

## Project structure

```
app/                  Next.js routes: landing, login, /app/* dashboard screens, /api/* routes
components/           Shell (sidebar/mobile nav) and shared UI
lib/data.ts           Types, seed data, pricing + metrics maths (single source of truth)
lib/store.tsx         Demo store: React context + localStorage persistence
services/api/         FastAPI billing service (main.py, requirements.txt)
db/                   PostgreSQL schema.sql + seed.sql
```

## Attribution

BillForge is original code written for this project. Its billing architecture (customers → plans → subscriptions → usage events → invoices) was informed by studying [Polar](https://github.com/polarsource/polar) (Apache-2.0), an open-source billing platform with a FastAPI + Next.js + PostgreSQL stack. No Polar code is included or copied; Polar is a far larger production platform and this is a small, self-contained demonstration of the same domain. All demo companies, people and amounts are fictional.

## v3 — humanize + functionality pass (2026-12-17)
Irregular real-shaped data (Fjordline Metrics AB, Hartwell & Grey LLP, TiffinStack…;
687,412 calls × $0.0038; invoice numbers with gaps; per-customer tax IDs, payment
methods, terms and dunning states). Landing adds a live event-stream terminal,
"Anatomy of an invoice" annotated sheet, a flat/seat/metered comparison playground,
ledger-table pricing, perforated ticker-tape and a finance FAQ with a worked
proration example. App: Cmd+K search, real notifications, CSV export
(invoices/customers), print/PDF invoice view, credit notes, partial payments with
balances, plan change with shown proration issuing an invoice, usage CSV import +
simulated batch + draft-from-unbilled, customer tax/terms editing, dunning timeline
with retry, persisted settings (company/currency/prefix/terms) reflected in invoice
rendering, undo toasts, validation and empty states throughout. Dashboard adds
invoiced-vs-collected cash-flow chart with 3/6-month range and hover, top customers
by billed revenue, and receivables aging buckets.

## Architecture

- Next.js 15 (App Router) + TypeScript + React 19, hand-written CSS design system (no UI kit).
- Seeded demo state in the browser (`localStorage`) so the live demo runs with zero keys and zero cost; numbers on screen are computed from that data.
- Node.js API routes under the app's `api/` folder mirror the domain for health/stats/data checks.
- `db/schema.sql` (+ seed where present) is the PostgreSQL schema for a production deployment on a free tier such as Neon or Supabase.
- `services/api/` — optional Python FastAPI service (see below); the web demo does not depend on it.

## License

MIT © 2026 Muhammad Ammar Amjad. See [LICENSE](LICENSE).

Pattern inspiration: polarsource/polar billing patterns (Apache-2.0). Original code; no source copied.
