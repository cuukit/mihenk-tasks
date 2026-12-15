# Paid orders can't be cancelled before they ship

A customer paid for an order this morning and called ten minutes later to
cancel it: wrong address, they'd rather order again. The warehouse hadn't
picked it yet, but the back office couldn't cancel it: `POST
/orders/:id/cancel` answers `409 INVALID_TRANSITION` for anything that isn't
pending. Support ended up asking the warehouse to "lose" the parcel, and the
three units it held are still missing from the stock count.

We need to be able to cancel a paid order as long as it hasn't shipped. The
money side is handled by finance in the payment provider, so this is only
about the order and the stock.

## Acceptance criteria

- The back office (admin key) can cancel a `paid` order with
  `POST /orders/:id/cancel`. It becomes `cancelled` like a cancelled pending
  order does.
- Its units were taken out of `onHand` when it was paid; cancelling it puts
  them back, so `GET /products/:id/stock` shows them on hand and available
  again.
- The storefront key may still cancel pending orders as today, but not paid
  ones: that's `403` and nothing changes.
- Shipped and delivered orders still can't be cancelled (`409
  INVALID_TRANSITION`, as today).
