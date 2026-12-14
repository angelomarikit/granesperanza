# Release gate (v0.1 — no PayMongo)

## Go / no-go

**GO** when all are true:

1. All migrations through `20251213220000_m21_analytics` applied on target project (`npm run db:migrate`).
2. `npm run verify` passes on `main`.
3. Manual regression matrix completed with **no Critical/High failures**.
4. Vercel env vars set (see `docs/deployment/vercel.md`).
5. Owner acknowledges **known gaps**: no online payments, no COGS in P&amp;L, no transactional email.

**NO-GO** if: open High audit item, failed checkout/refund/booking collision test, or unauthorized cross-branch read reproduced.

## Pre-deploy checklist

- [ ] Supabase dashboard backup / point-in-time recovery confirmed for paid plan
- [ ] `npm run db:migrate` — local list matches remote
- [ ] `npm run db:types` committed if schema changed
- [ ] Rotate any keys leaked during testing
- [ ] Smoke public routes without staff session
- [ ] Smoke owner consolidated report

## Deploy (Vercel)

1. Connect repo; framework **Vite**; build `npm run build`; output `dist`.
2. Set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` for Production + Preview.
3. Do **not** set service role on Vercel for static hosting.
4. Deploy; verify `/`, `/book/salon`, `/login`, `/internal`.

## Rollback

| Layer | Action |
|-------|--------|
| Frontend | Redeploy previous Vercel deployment (instant) |
| Database | **No automatic down migration.** Restore from backup or ship forward-fix migration. Document incident in ADR if schema reverted. |
| Auth | Unaffected by app rollback |

## Post-deploy monitoring (lightweight)

- Supabase → Logs: spike in 4xx on RPCs
- Spot-check `audit_log` for payroll approvals
- Owner reviews first-week KPI totals vs POS expectations

## Explicitly not in this release

- PayMongo / card deposits / webhooks
- Email/SMS confirmations
- n8n automation
- Docker-less remote pgTAP (use CI or local Docker for DB tests)