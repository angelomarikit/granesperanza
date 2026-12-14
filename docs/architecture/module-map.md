# Module map

Ownership follows agent profiles in `agents/`. Only one agent should own a migration or shared shell component at a time.

## Repository layout

| Path | Purpose | Lead agent |
|------|---------|------------|
| `src/core/` | Auth scope, shell layout, shared UI primitives, catalog/CRM/POS data access | 02, 03, 05 |
| `src/domains/salon/` | Appointments, therapists, commissions | 04, 05 |
| `src/domains/reception/` | Inquiries, quotes, events | 04, 05 |
| `src/domains/hotel/` | Rooms, stays, housekeeping, folio | 04, 05 |
| `src/domains/owner/` | Org/branch/staff administration | 01, 05 |
| `src/public/` | Landing and three booking journeys | 06, 05 |
| `src/analytics/` | Dashboards, KPI queries, exports | 07, 05 |
| `src/integrations/` | Webhooks, payment and notification adapters | 06, 03 |
| `src/lib/` | Client-safe config and cross-cutting utilities | 01, 05 |
| `supabase/migrations/` | Versioned SQL schema and RLS | 03 |
| `supabase/functions/` | Edge Functions (payments, webhooks) | 03, 06 |

## Branch workspaces (target)

| Branch key | Business division |
|------------|-------------------|
| `salon_main` | Salon & Clinic — Gran Esperanza |
| `salon_sm` | Salon & Clinic — SM |
| `reception_main` | Reception & Events |
| `hotel_main` | Hotel |

## Shared modules (single implementation)

Dashboard, POS, catalog/prices, inventory ledger, customers, calendar, attendance, payroll inputs, expenses, reports — specialized by domain workflows, not by duplicate codebases.