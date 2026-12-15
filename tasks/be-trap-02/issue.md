# Let loyalty members pay with their points

Members collect points on every paid order, but the only thing points do
today is move them up a tier. People keep writing in to ask how to spend
them, and "you can't" is not a great answer for a loyalty program.

We'd like customers to be able to put their points towards an order at
checkout.

## Acceptance criteria

- `POST /orders` and `POST /cart/quote` accept an optional `pointsToRedeem`
  (a whole number of points). The quote shows what checkout would charge
  with them, as it does for coupons.
- The points come off the order as a new amount, `pointsDiscountCents`,
  next to the coupon's `discountCents`, and the order's total goes down by
  it.
- A customer can't redeem more points than they have: that's a
  `422 INSUFFICIENT_POINTS` and nothing is placed.
- The redeemed points leave the customer's balance when the order is paid.
  If the order is cancelled before that, the balance doesn't change; if a
  paid order is refunded, the points go back.
- Points can't take an order's total below zero.
- `GET /customers/:id/loyalty` keeps showing the current balance.
