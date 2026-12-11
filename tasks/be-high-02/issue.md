# Per-customer coupon limits and first-order coupons

Marketing wants two kinds of coupon we can't express today:

- "Once per customer" (or twice, or N times): today a coupon has only a
  global `maxRedemptions`, so `WELCOME10` can be used by the same person on
  every order until the global cap is reached.
- "First order only": a welcome coupon for people who have never ordered.

The storefront also shows a coupon's discount before checkout with the
preview endpoint; it should tell the customer up front when a coupon won't
work for them, rather than at checkout.

## Acceptance criteria

- `POST /coupons` accepts two new optional fields:
  - `perCustomerLimit`: an integer of at least 1, or `null` for no limit
    (the default).
  - `firstOrderOnly`: a boolean, default `false`.

  Invalid values are refused with `400 VALIDATION_ERROR` and a `details`
  entry naming the field. Both fields appear on every coupon returned by the
  API (`POST /coupons`, `GET /coupons/:code`, `GET /coupons`), with their
  defaults when not given.
- `POST /orders` with a coupon that the customer has already used on
  `perCustomerLimit` orders is refused with `422` and error code
  `COUPON_LIMIT_REACHED`.
- `POST /orders` with a `firstOrderOnly` coupon by a customer who already has
  an order is refused with `422` and error code `COUPON_FIRST_ORDER_ONLY`.
- Cancelled orders don't count for either rule. Pending and paid orders do.
- A refused order places nothing: no stock is reserved and the coupon's
  `timesRedeemed` doesn't change.
- `POST /coupons/:code/preview` accepts an optional `customerId` in its body.
  When it is given, the preview applies the same two rules and answers with
  the same errors as checkout would; a `customerId` that doesn't exist is
  refused with `422 UNKNOWN_CUSTOMER`. Without `customerId` the preview works
  as today.
- The existing coupon rules (active, expiry, `maxRedemptions`,
  `minSubtotalCents`) work as before.
