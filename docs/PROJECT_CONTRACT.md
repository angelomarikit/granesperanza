# Shared project contract

## Scope and role model
- Organization: Gran Esperanza; divisions: Salon & Clinic, Reception & Events, Hotel.
- Branch/workspace: Salon Main, Salon SM, Reception Main, Hotel Main.
- Owner: organization-wide authorized access. Division manager: assigned division/branches only. Branch manager, cashier, staff: assigned branches and permitted capabilities. Customer: own bookings only. Employees may hold multiple assignments explicitly.
- Permission checks apply independently to navigation, API, SQL, exports, realtime, storage and background jobs. No blanket read for authenticated users. Payroll, clinical/sensitive notes and owner profit reports require separate permission.
- Scope columns and relational constraints must prevent mismatched organization, business and branch IDs.

## Shared modules
Dashboard, POS, sales/refunds, product/service catalog and prices, inventory movements and adjustments, customers, calendar, attendance, payroll, expenses and reports. Reuse shared services and UI; specialize domain workflows. Owner can manage business/branch and staff access. Store money in exact decimal or integer minor units; timestamps in UTC, display Asia/Manila. Use immutable transaction snapshots of price, quantity, discount and taxes; corrections through traceable reversal, not silent deletion. Payroll rules require owner confirmation and applicable compliance review.

## Domain workflows
Salon: branch/service/staff selection, appointment and duration, therapist availability, commissions, consumables and service completion.
Reception: inquiry, quote, venue/resources, event schedule, deposit, confirmed reservation, settlement/cancellation. Inquiry is not a confirmed booking.
Hotel: room types and unique rooms, stay date ranges, availability, deposits, check-in/out, housekeeping and guest folio. Prevent overlapping confirmed stays.
Public landing: three immediately visible choices; separate guided flows for salon/spa/clinic appointment, reception inquiry, hotel room booking. Public endpoints disclose only published catalog and limited availability.

## Design
One internal shell and token system; consistent responsive sidebar, page headers, filters, tables, status and action controls. Unique workflows, not unique visual systems. Public pages may use a distinct hospitality brand treatment with consistent accessible controls. Brand assets and colors require approval; don't invent a final brand palette. Desktop full-width content, mobile adaptive layouts. Accessible keyboard/focus behavior, readable contrast, useful empty/loading/error states.

## Engineering contracts
Keep typed domain entities/data-access layer; avoid raw database calls dispersed in view components. Use validated backend operations for atomic checkout, stock movements, bookings and payment state transitions. Booking/financial concurrency enforced in Postgres transactions and constraints, not solely UI. Webhooks verified, idempotent, replay-safe; secrets server-side. Store external notification delivery status; failures must not reverse committed sales. Migrations versioned and tested on staging; retain rollback or forward-fix plan. Regenerate DB types after schema changes.

## Reporting
Use reconciled source records; distinguish posted sales, refunds, collected payments, outstanding balances, deposits, COGS, operating expenses and payroll. Revenue recognition rules explicitly approved; do not label cash receipts as profit. Consolidated totals must avoid double count, including inter-branch transfers. Incomplete data displays unavailable with reason, not zero. Date/time and scope filters consistent.

## Definition of done
Permission matrix tested with owner, both salon branches, reception and hotel staff and public user; direct API denial tested. No cross-scope data leakage or unauthorized writes. Validated migrations, atomic workflows, responsive/accessibility checks, real loading/error states, typecheck, lint, tests and production build run where available. Record commands/results, known gaps and deployment plan; unrun tests are not passes.