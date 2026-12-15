# Shipping by order value, from the new rate card

Our carrier moved us to a new contract on the 1st. Instead of one flat price
per parcel, what we pay now depends on the value we declare for it, and on
mid-sized orders we've been paying the carrier more than the 4.99 we charge
ever since. Finance put the new rate card in `docs/shipping-rates.md`, next to
the API docs, last week.

## Acceptance criteria

- Shipping on a new order follows the bands of the rate card, by the order's
  merchandise subtotal, instead of the flat 4.99.
- Free shipping from 50.00 of merchandise stays as it is.
- Orders that were already placed keep the shipping they were charged.
- The `shippingCents` line of the Orders table in `docs/api.md` describes the
  new rule.
