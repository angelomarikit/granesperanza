# Payments integration — deferred

PayMongo and online deposits are **not** part of the v0.1 release (Phase 7 gate).

When approved later:

1. Edge Function creates payment intent (service role server-side only).
2. Webhook handler: signature verify, idempotent on provider event ID.
3. Never treat browser return URL as proof of payment.
4. Link hotel `deposit_minor` and reception quotes to payment rows.
5. Extend QA matrix with webhook retry and duplicate event cases.

Until then, public booking copies state that confirmation does not imply card payment.