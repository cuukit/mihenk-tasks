# Pass price corrections on to unpaid orders

When we lower a product's price (a correction, or a promotion that starts
earlier than planned), customers who placed an order a few minutes before
and haven't paid yet still have the old, higher price on their order. Support
then cancels the order and asks the customer to place it again, which people
find annoying and some of them just don't come back.

We'd like unpaid orders to pick up a lower price automatically, so a customer
always pays the best price we're showing until the moment they pay.

## Acceptance criteria

- When `PATCH /products/:id` lowers `priceCents`, every `pending` order that
  contains the product gets the new price as `unitPriceCents` on those lines,
  with `lineTotalCents` updated.
- The order's `subtotalCents`, `discountCents`, `shippingCents`, `taxCents`
  and `totalCents` are recomputed with the usual pricing rules, and its
  `updatedAt` is set.
- The customer never ends up paying more than before because of the update.
- Price increases don't change existing orders.
- `paid` and `cancelled` orders are never changed.
