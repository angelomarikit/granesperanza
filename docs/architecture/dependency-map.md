# Dependency map

## External services

| Service | Usage | Secrets location |
|---------|--------|------------------|
| Supabase | Auth, Postgres, RLS, Realtime, Storage, Edge Functions | `.env.local` (anon); server-only keys in Edge/CI |
| Vercel | Hosting, preview deployments | Vercel project env |
| PayMongo (optional) | Public deposits | Edge Functions only (Phase 5) |
| Email/SMS providers (optional) | Booking notifications | Edge Functions only (Phase 5) |

## NPM packages (Phase 0)

| Package | Role |
|---------|------|
| `react`, `react-dom` | UI |
| `vite`, `@vitejs/plugin-react` | Build and dev server |
| `typescript` | Type safety |
| `tailwindcss`, `@tailwindcss/vite` | Styling (design tokens in Phase 1) |
| `eslint`, `typescript-eslint` | Lint |

Planned Phase 1+ (not installed until needed): `@supabase/supabase-js`, router, query client, form validation — add when implementing auth and data layer.

## Implementation phase dependencies

```text
Phase 0 (repo) ──► Phase 1 (design + DB spine)
       │
       └──► Phase 2 (shared POS slice) ──► Phase 3 (HR/expenses)
                    │
                    ├──► Phase 4 (salon | reception | hotel domains)
                    │         └──► Phase 5 (public booking)
                    └──► Phase 6 (analytics)
                              └──► Phase 7 (QA / release gate)
                                        └──► Phase 8 (admin, exports, domain depth, COGS)
                                                  └──► Phase 9 (payments, notifications, automation) [optional]
```

Phase 8 spec: `docs/architecture/phases/phase-8-operations-maturity.md` · Backlog: `docs/architecture/phase-8-backlog.md` · ADR: `docs/adr/003-phase-8-operations-maturity.md`.

## Migration ordering

See orchestration plan in architecture audit: organizations → memberships/RLS → catalog → inventory → sales RPCs → domain tables → reporting views. Do not apply migrations to production without staging dry run and owner approval.