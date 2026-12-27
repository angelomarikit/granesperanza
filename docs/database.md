# Database (Supabase)

Project: **gran esperanza** (`mwwbkkyltuttizvnnugm`), linked via `supabase link`.

## Two workflows

### A — Linked remote (no Docker) — recommended on this machine

Uses your hosted Supabase database. Does **not** require Docker Desktop.

```bash
npm run db:migrate    # compare local vs remote migration history
npm run db:push       # apply pending migrations (add --yes when prompted)
npm run db:types      # regenerate TypeScript types from remote schema
npm run db:test       # pgTAP via Docker container (connects to remote); requires Docker Desktop
```

First-time apply (when remote is empty):

```bash
npx supabase db push --linked --yes
npm run db:types
```

### B — Local stack (Docker required)

```bash
npm run db:start      # Docker must be installed and running
npm run db:reset      # wipe local DB and re-apply all migrations
npm run db:test:local
npm run db:types:local
```

If you see `docker: command not found`:

- Use workflow **A** for migrations and types (`db:push`, `db:types`) — no Docker needed.
- Do **not** use `db:reset`, `db:start`, or `db:types:local` (those target the local stack).
- `npm run db:test` still launches a **Docker** image to execute pgTAP, even with `--remote`. Install Docker Desktop for tests, or run the SQL in `supabase/tests/database/` manually in the Supabase SQL editor.

## Migrations (Phase 1)

| File | Purpose |
|------|---------|
| `20251213010000_m1_org_structure.sql` | Organizations, businesses, branches, seed |
| `20251213020000_m2_m3_profiles_roles_memberships.sql` | Profiles, roles, capabilities, memberships, auth trigger |
| `20251213030000_m4_rls_helpers_policies.sql` | RLS helpers and default-deny policies |
| `20251213035000_membership_scope_integrity.sql` | Composite FK: membership business matches branch |
| `20251213040000_m5_customers_catalog.sql` | Customers, catalog items (Phase 2) |
| `20251213050000_m6_inventory.sql` | Stock locations, ledger, balances view |
| `20251213060000_m7_sales.sql` | Sales, lines, payments, refunds |
| `20251213070000_m8_checkout_rpc.sql` | `checkout_sale`, `receive_stock`, `post_sale_refund` |
| `20251213080000_m9_phase2_rls.sql` | RLS for commerce tables |
| `20251213100000`–`20251213145000` | Phase 3: attendance, expenses, payroll, audit, RLS |
| `20251227000000_m29_pos_line_pricing.sql` | POS manual unit prices and line discounts for checkout and folio charges |
| `20251228000000_m30_hotel_rooms_floors_types.sql` | Hotel floor inventory and extra beds |
| `20251228010000_m31_hotel_maintenance_booking.sql` | Hotel maintenance and booking restrictions |
| `20251230000000_m32_booking_notes_payments.sql` | Customer booking notes, cancellation, and payment statuses |
| `20251230010000_m33_pos_photo_attachments.sql` | Optional POS photo attachments |
| `20251230020000_m34_hotel_two_room_types_requests.sql` | Queen Deluxe and Suite Deluxe inventory and public hotel booking requests |

**Do not** run migrations against production without owner authorization; the linked project is your hosted dev/staging target.

## Staff access

New auth users get a `profiles` row via trigger but **no branch access** until an owner inserts `memberships` rows.

## Security docs

See `docs/security/role-capability-matrix.md` and ADR-002.