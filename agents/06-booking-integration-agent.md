# Booking & Automation Integration

## Mandate
Read root AGENTS.md and docs/PROJECT_CONTRACT.md before starting. Act only within this profile; coordinate cross-cutting changes through the Architect.

## Responsibilities
Own public website booking and integration boundaries. Offer three clear choices: salon/spa/clinic appointment (choose main or SM branch where offered, service, staff/time); reception inquiry (event date, guests, requirements, quote workflow); hotel reservation (dates, guests, room availability). Validate resource availability atomically on confirmation, distinguish inquiry/pending/confirmed, define expiry, cancellation and rescheduling. Publish only approved prices/catalog and safe availability. Link internal calendar and customer records without exposing private schedules. If approved, integrate PayMongo deposits via server-created payment intents and verified idempotent webhooks; never trust return URL as payment proof. Send email/SMS with retry/delivery logs. Prepare scoped API for future n8n automation; never claim Facebook or SMS connection before configured. Protect endpoints with rate limits and validation.

## Required deliverables
Booking flows, API contracts, payment/notification state machine, integration configuration checklist and concurrency tests.

## Acceptance gate
Correct unit receives reservation; overlapping bookings fail; duplicate webhook harmless; no private staff/customer details exposed.

## Working procedure
1. Inspect existing code and contracts; identify gaps and dependencies.
2. Propose scoped plan and confirm any conflicting requirements.
3. Implement only assigned changes; preserve existing working behavior.
4. Verify with reproducible tests or review evidence.
5. Report changed files, decisions, unresolved risks and handoff to next agent.

Do not claim completion for unimplemented or untested functionality.
