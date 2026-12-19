# cl-10: grading notes

A checklist task (Mihenk's docs/checklist.md) of nine items on shop-ledger:
stock adjustments with a history of the back office's changes to `onHand`,
and returns of delivered orders. Synthetic, written for set 0.8; not
calibrated (authored without model spend).

The reference adds two repositories (`adjustments`, `returns`), a return
service, adjustment/history methods on the inventory service, the routes,
the export column and the docs: 12 source files (high).

## Items

- **i1, adjustments.** `POST /products/:id/stock/adjustments` moves `onHand`
  by `delta`, answers `201` with `{ id, productId, delta, reason,
  onHandAfter, createdAt, createdBy }`, and the entry is listed by
  `GET /products/:id/stock/adjustments`, oldest first. Validation: `delta`
  a whole number other than 0, `reason` 1-200 characters, `details` naming
  the field; unknown product `404` on both. The history endpoint itself is
  shared ground: i3 and i7 read it too.
- **i2, the reserved floor.** An adjustment that would take `onHand` below
  `reserved` is `409 STOCK_BELOW_RESERVED` and changes nothing; exactly
  `reserved` is allowed; with nothing reserved that means `onHand` cannot go
  below 0. Interacts with the existing rule of `PUT /products/:id/stock`:
  the new endpoint has to reuse it, not invent a `400` of its own.
- **i3, counts in the history (the easy one to overlook).** The existing
  `PUT /products/:id/stock` must now write a `count` entry with the
  difference as `delta`, and nothing when the count matches; paid orders
  leave no entry. Item 3 only says "every change ... is in that history",
  so a tool that builds the new endpoints and never goes back to the old
  one misses it. Its test also pins that sales (`commit` on pay) are not
  recorded, which a tool hooking the stock repository's every write would
  get wrong.
- **i4, roles.** The storefront key gets `403` on the two adjustment
  endpoints and on returns. (At the base those paths are `404`.)
- **i5, only delivered orders.** `409 ORDER_NOT_RETURNABLE` for pending,
  paid, shipped and cancelled orders; the returned order keeps its status,
  amounts and items; `400` for invalid bodies, `404` for an unknown order.
- **i6, quantities over all returns.** `422 RETURN_EXCEEDS_ORDERED` for more
  units than were bought minus every earlier return of the order, for a
  product not on the order (and the whole return is refused with it), and
  when one return names the same product twice. Interacts with i5/i7: only
  an accepted return counts, and the check must sum earlier returns
  (`wrong-limit-per-return.patch` checks each return alone).
- **i7, restocking.** Resellable units raise `onHand` and `available` and
  write a `return` entry into the history built for i1; damaged units do
  neither (`wrong-restocks-damaged.patch` restocks both). This is where the
  history and the returns meet.
- **i8, the finance export (the far-away change).** `GET
  /exports/orders.csv` gets `returned_items`, the units returned on the
  order so far whatever the condition, `0` for none; the existing columns
  keep their names and values (`items` stays what was bought). The export
  lives in `src/exports/` and `exportService.js`, away from the routes and
  services the rest of the work touches.
- **i9, docs.** Rows for the three endpoints in the endpoint table of
  `docs/api.md`, each saying admin, and `returned_items` in the Finance
  export section.

## Separability

The shared ground every partial keeps: both adjustment routes, the history
endpoint, the returns route, the repositories and the return service's
happy path. `without-i1` keeps the validation and the reserved check but
neither moves `onHand` nor records the adjustment; every other partial
removes only its item's code (a check, a recording, a role, a column, the
docs). Each item's tests use only the base's endpoints and this shared
ground, so each partial fails exactly its own item.

## Wrong solutions

- `wrong-limit-per-return.patch`: checks each return against the units
  bought, ignoring earlier returns of the order. Fails i6.
- `wrong-restocks-damaged.patch`: puts every returned unit back on the
  shelf, damaged ones too. Fails i7.
