# One place for coupon discount rules

How much a coupon takes off is computed twice: once at checkout
(`POST /orders`, which the cart quote shares) and once for the storefront's
coupon preview (`POST /coupons/:code/preview`). The two copies are written
differently and nothing keeps them in step. Marketing wants new coupon types
next quarter (the first is "X off per $100 spent"), and adding each type in
two places, plus in the coupon validation, is how checkout and preview will
end up disagreeing.

This is a refactor: what customers are charged must not change. The goal is
that a coupon type is defined once, by registering a rule, and both checkout
and preview use it.

What we have in mind:

- The pricing module that already holds the coupon checks
  (`checkCouponUsable`) gets two more exports:
  - `registerDiscountRule(type, rule)`: registers a coupon type. `rule` is a
    function `(coupon, subtotalCents) => discountCents`.
  - `applyDiscount(coupon, subtotalCents)`: the discount in cents for
    `coupon` (an object with at least `type` and `value`, like the coupons the
    API returns) on that subtotal, using the rule registered for
    `coupon.type`. It throws for a type nobody registered.
- Whatever a rule returns, `applyDiscount` never gives less than `0` or more
  than the subtotal.
- `percent` and `fixed` become registered rules there, behaving as today.
- Checkout and preview get their discount only from `applyDiscount`, so a
  rule registered at runtime works in both without touching anything else.
- `POST /coupons` accepts any registered type (`value` still a positive
  integer, `percent` still at most 100) and still refuses an unregistered one
  with `400 VALIDATION_ERROR` on `type`.
- Totals, rounding, error codes and response shapes stay exactly as they are.
