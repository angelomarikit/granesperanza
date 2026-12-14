# Gran Esperanza Business OS

Unified internal operations and public booking for **Salon & Clinic** (Main + SM), **Reception & Events**, and **Hotel** — one organization, branch-scoped access, shared POS/inventory/customers.

## Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS 4
- **Backend:** Supabase (Postgres, Auth, RLS, Realtime, Storage, Edge Functions)
- **Hosting:** Vercel (target)

## Prerequisites

- Node.js 20+ (22 recommended for CI parity)
- [Supabase CLI](https://supabase.com/docs/guides/cli) for local database (Phase 1+)
- Docker (for `supabase start`, optional until DB work begins)

## Setup

```bash
npm install
cp .env.example .env.local
# Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY when a project exists
npm run dev
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Vite dev server (default http://127.0.0.1:5173) |
| `npm run typecheck` | TypeScript project build |
| `npm run lint` | ESLint |
| `npm run test` | Unit tests (Vitest) |
| `npm run verify` | typecheck + lint + test + build (release gate) |
| `npm run build` | Production build |

## Project docs

- [`AGENTS.md`](./AGENTS.md) — mandatory agent instructions
- [`docs/PROJECT_CONTRACT.md`](./docs/PROJECT_CONTRACT.md) — scope, permissions, engineering contracts
- [`docs/architecture/`](./docs/architecture/) — module and dependency maps
- [`docs/adr/`](./docs/adr/) — architecture decision records
- [`agents/`](./agents/) — Cursor agent role prompts

## Supabase

Linked project: set `VITE_*` in `.env.local` (see `.env.example`). Migrations live in `supabase/migrations/`.

**Without Docker** (remote linked DB):

```bash
npm run db:push     # apply migrations (--yes if prompted)
npm run db:types
npm run db:test
```

**With Docker** (optional local stack): `npm run db:start` then `npm run db:reset`. See `docs/database.md`.

## Implementation phases

**Phase 7 (shipped):** QA audit, regression matrix, release gate, Vercel config, `npm run verify` in CI.

**Phase 8 (planned):** staff admin, sales history/exports, salon/reception/hotel workflow completion, catalog unit cost + COGS in KPIs. See [`docs/architecture/phases/phase-8-operations-maturity.md`](docs/architecture/phases/phase-8-operations-maturity.md). PayMongo remains Phase 9.

Phase 0 → … → **release gate (7)** → **operations maturity (8)**. Deploy: `docs/deployment/vercel.md` · QA: `docs/qa/release-gate.md`.