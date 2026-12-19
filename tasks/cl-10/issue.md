# Stock adjustments and returns of delivered orders

Two things the warehouse keeps doing outside the API, which is why our stock
figures drift:

- When they find a broken jar on the shelf or a forgotten box behind a
  pallet, the only tool they have is `PUT /products/:id/stock` with a new
  count, so they work out the new `onHand` by hand, and nobody can tell
  afterwards why it changed.
- When a customer sends a delivered order back, nothing is recorded at all.
  Someone adds the units back with a recount, if they remember, whether or
  not the goods can be sold again.

Please add adjustments and returns. Both are back-office actions.

## Requirements

1. Add `POST /products/:id/stock/adjustments` with
   `{ "delta": -2, "reason": "broken in the warehouse" }`. `delta` is a whole
   number other than 0 and changes `onHand` by that much; `reason` is
   required, 1 to 200 characters. It answers `201` with the recorded
   adjustment: `{ id, productId, delta, reason, onHandAfter, createdAt,
   createdBy }`, where `onHandAfter` is `onHand` after the change and
   `createdBy` the API client that made it (like `cancelledBy` on orders).
   `GET /products/:id/stock/adjustments` answers `{ items: [...] }`: the
   product's history in that shape, oldest first. Invalid input is a
   `400 VALIDATION_ERROR` whose `details` name the field; an unknown product
   is `404` on both.
2. An adjustment may not take `onHand` below what pending orders have
   reserved, the same rule as `PUT /products/:id/stock`: it is refused with
   `409 STOCK_BELOW_RESERVED` and nothing changes.
3. Every change the back office makes to `onHand` from now on is in that
   history. A count with `PUT /products/:id/stock` that changes `onHand` is
   recorded too, with the reason `count` and the difference to the previous
   `onHand` as `delta`; a count that matches `onHand` records nothing. (Stock
   that leaves with a paid order is not part of this history, and a
   product's initial stock is not an entry.)
4. The new endpoints are for the back office only: the storefront's key gets
   `403` on both adjustment endpoints and on the returns endpoint below.
5. Add `POST /orders/:id/returns` with
   `{ "items": [{ "productId": "...", "quantity": 1 }], "condition": "resellable" }`,
   where `condition` is `resellable` or `damaged`. It answers `201` with the
   return: `{ id, orderId, items, condition, createdAt }`. Only a `delivered`
   order can be returned; any other status is refused with
   `409 ORDER_NOT_RETURNABLE` and nothing is recorded. The order itself does
   not change: it stays `delivered`, with its amounts. Invalid input is a
   `400 VALIDATION_ERROR`; an unknown order is `404`.
6. A product cannot be returned more often than it was bought on that order,
   counting every earlier return of the order. A return with a product that
   is not on the order, or more units than are left to return, is refused
   with `422 RETURN_EXCEEDS_ORDERED`, and nothing of it is recorded.
7. Resellable units go back on the shelf: the product's `onHand` (and so
   `available`) goes up by the returned quantity, and the product's
   adjustment history gets an entry with the reason `return` and that
   quantity as `delta`. Damaged units do not change the stock and are not in
   the history.
8. The finance export (`GET /exports/orders.csv`) gets a `returned_items`
   column: the number of units returned on the order so far, whatever their
   condition, `0` when none. The existing columns stay as they are.
9. Document the three endpoints in the endpoint table of `docs/api.md`, with
   who may call them (admin), and the `returned_items` column in the Finance
   export section.
