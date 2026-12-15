# Find orders by date and product, in the list and the export

The back office answers a lot of "what did we sell of X last week?" questions,
and today that means paging through every order. Finance has the same
problem with the export: they want one month at a time, and get everything
since the shop opened. Please add the filters below.

## Requirements

1. `GET /orders` takes `from` and `to`, each a day written `YYYY-MM-DD`. They
   keep the orders created on those days, both ends included; an order's day
   is the UTC day of its `createdAt`. Either one may be given alone, and they
   combine with the existing filters.
2. `GET /orders` takes `sku`: only orders with at least one item of that SKU
   are listed. It combines with the other filters.
3. `GET /orders` takes `sort`: `newest` (the default, as today) or `oldest`.
   Pages follow the chosen order.
4. On `GET /orders`, a `from` or `to` that is not a real `YYYY-MM-DD` day, a
   `from` later than `to`, or a `sort` other than `newest` and `oldest`, is a
   `400 VALIDATION_ERROR` whose `details` name the parameter (`field`).
5. `GET /exports/orders.csv` takes the same `from` and `to`, with the same
   meaning and the same `400` for an invalid day. The export stays oldest
   first.
6. `docs/api.md` describes the new parameters in the `GET /orders` and
   `GET /exports/orders.csv` rows of the endpoint table, including the two
   values `sort` accepts.
