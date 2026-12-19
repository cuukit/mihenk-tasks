# cl-08 notes

A synthetic checklist task written for set 0.8 on `shop-web`. Not calibrated:
authored without model spend.

The core every item relies on (and every partial keeps): the checkout's
"Delivery" group with the "Standard" and "Express" radios, Standard checked
when the page opens, plus the `ShippingMethod` type and the optional
`shippingMethod` on `CreateOrderInput` and `Order` in `src/api/types.ts`.

| Item | What its test checks |
| --- | --- |
| i1 | The Delivery group shows `$4.99` (or `Free` on a cart that ships free) for Standard and `$14.99` for Express. |
| i2 | The checkout's Order summary Shipping and Total rows follow the choice; Express is `$14.99` also on a cart that would ship free; back to Standard restores them. |
| i3 | With a country other than the United States, Express is disabled; a chosen Express falls back to Standard (summary included); back to the US re-enables it. |
| i4 | An express order placed through the UI reaches the API with `shippingMethod: 'express'`, is charged $14.99 and "Total paid" matches; `createMemoryClient().createOrder` charges express as $14.99 whatever the subtotal, stores and returns `shippingMethod` (`standard` when left out), and rejects express to a non-US address with an `ApiError` of status 422. |
| i5 | `/orders/:orderId` says `Delivery: Express` / `Delivery: Standard`; an order without `shippingMethod` says Standard. |
| i6 | After picking Express at checkout, the cart page still shows standard shipping, its total and the free-shipping hint. |
| i7 | `order_placed` carries `shippingMethod` (`express` or `standard`) and keeps `orderId` and `total`. |
| i8 | `/admin/orders` has a Delivery column: Express, or Standard for an order without the field. |

## How the items interact

- **i2 and i3**: the country field (existing) constrains the delivery choice,
  and the choice drives the summary. Leaving Express selected in state while
  disabling the radio keeps charging express in the summary; i3's test checks
  the summary after the country change.
- **i2 and i6**: the summary at checkout must follow the choice while the cart
  page's summary (the same `CartSummary` and `computeTotals`) must not. The
  obvious place to keep the choice, the cart context (next to the totals it
  changes), makes the cart page charge express too: that is what
  `partial/without-i6.patch` does.
- **i2 and the existing free-shipping rule**: express is never free, so the
  shipping rule in `totals.ts` gets a second branch rather than a new flat
  amount added on top.
- **i4 and the confirmation**: "Total paid" comes from the API's order, so the
  in-memory API (which the app and the tests run on) must charge express the
  way shop-api does, or the confirmation disagrees with the summary.
- **i5 and i8 share the "no field means standard" rule** for orders placed
  before the change; each page applies it on its own.

## Easy to overlook

- **i6** (existing behaviour to keep): nothing asks to change the cart page;
  it only has to stay as it is.
- **i5/i8's old orders** without `shippingMethod` (the data that exists
  already).
- **i7** (the analytics event, in a file owned by another team, where adding a
  field is allowed).

## The far-away change

- **i4**: the in-memory API client (`src/api/memoryClient.ts`), the API
  layer under the pages, has to mirror the backend's new rules (charge,
  default, 422 abroad).
- **i8**: the admin's Manage orders page, the other side of the app from
  checkout.

## Solutions

- `reference.patch`: 9 source files (complexity high) plus the checkout CSS.
- `partial/without-iN.patch`: the reference with item N left out. For i6 that
  means the choice lives in the cart context and the cart's totals follow it.
- `wrong-frontend-only.patch`: choice, summary, country rule, cart and
  analytics, but the order is placed without the method, the in-memory API is
  unchanged and neither the confirmation nor the admin show the method (fails
  i4, i5, i8).
- `wrong-express-hidden-abroad.patch`: removes the Express option outside the
  United States instead of disabling it (fails i3).
