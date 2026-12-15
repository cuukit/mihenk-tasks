# Partial refunds on orders

Finance gives money back for a damaged item or a late delivery, but today
the only record of it is a spreadsheet. We want refunds recorded against the
order in the API, so that the numbers can be reconciled.

## What we need

- `POST /orders/:id/refunds` (admin) with `{ "amountCents": 1250, "reason":
  "..." }` records a refund and answers `201` with the refund: `id`,
  `orderId`, `amountCents`, `reason` and `createdAt`. `amountCents` is a
  whole number of cents, at least 1; `reason` is required (1 to 200
  characters). Invalid input is a `400 VALIDATION_ERROR` like elsewhere.
- An order can have several refunds, but together they may never exceed
  what was paid (`totalCents`). A refund that would go over is refused with
  `422 REFUND_EXCEEDS_TOTAL` and nothing is recorded.
- Only orders that were paid can be refunded: `paid`, `shipped` or
  `delivered`. A pending order is refused with `409 ORDER_NOT_REFUNDABLE`.
- `GET /orders/:id/refunds` (admin) answers `{ "items": [...],
  "refundedCents": ..., "remainingCents": ... }`: the refunds oldest first,
  their sum, and what is left to refund.
- A refund is a record of its own: the order's amounts and its status don't
  change.
- Unknown order: `404`. The storefront key gets `403` on both.
