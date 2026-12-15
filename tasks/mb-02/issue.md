# Put a paid order on hold

Twice this month the risk team spotted a suspicious paid order after it was
already on the warehouse's list, and the only way to stop it from shipping
was to message the warehouse and hope. We'd like a proper hold.

## What we need

- `POST /orders/:id/hold` (admin) with a body `{ "reason": "..." }` puts a
  `paid` order on hold: its status becomes `on_hold`. The reason is required
  (1 to 200 characters); keep it with the order, the back office will show it
  later.
- While an order is on hold it can't be shipped: `POST /orders/:id/ship`
  answers `409 INVALID_TRANSITION`.
- `POST /orders/:id/release` (admin) takes it off hold: the status goes back
  to `paid` and it can ship again. Releasing an order that isn't on hold is a
  `409 INVALID_TRANSITION` and changes nothing.
- Only paid orders can be held; holding a pending, shipped, delivered or
  cancelled order is a `409 INVALID_TRANSITION`.
- `GET /orders?status=on_hold` lists the held orders.
- Holding and releasing don't touch stock or amounts: the order is still
  paid as far as money and the warehouse count go.
- The storefront key gets `403` on both endpoints.
