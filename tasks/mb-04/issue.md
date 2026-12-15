# Show the promised delivery date on orders

Customers keep asking support "when will it arrive?". The answer is always
the same rule, so let's put it on the order and let the storefront show it.

## The rule

The promised delivery date is the day the order is placed (its UTC date)
plus 5 business days. Business days are Monday to Friday; we don't handle
public holidays yet. Count forward one day at a time and only count weekdays,
so an order placed on a Friday is promised for the next Friday, and one
placed on a Saturday or Sunday also for the Friday after.

Operations wants to change the 5 without a release when the carrier is slow:
read it from the environment variable `SHOP_DELIVERY_BUSINESS_DAYS`
(default 5).

## Acceptance criteria

- Every order response (placing it, `GET /orders/:id`, `GET /orders`, and
  the rest) has `promisedDeliveryDate` as `YYYY-MM-DD`.
- It is fixed when the order is placed: paying, shipping or a later change of
  the setting doesn't move it.
- Document it with the other order fields.
