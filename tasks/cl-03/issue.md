# A customer summary for support

When a customer calls, support wants to see at a glance how much they have
bought from us and when they last ordered, without scrolling through the
order list. Please add a summary endpoint.

## Requirements

1. Add `GET /customers/:email/summary`, returning
   `{ email, orderCount, totalSpentCents, lastOrderAt }` for the orders placed
   with that email. `orderCount` counts the customer's orders, leaving out
   cancelled ones.
2. `totalSpentCents` is the sum of `totalCents` of the customer's orders that
   are `paid`, `shipped` or `delivered`. Pending and cancelled orders add
   nothing.
3. `lastOrderAt` is the `createdAt` of the customer's most recent order,
   whatever its status.
4. The email matches regardless of case: `Ada@Example.com` and
   `ada@example.com` are the same customer, both in the path and on the
   orders.
5. An email with no orders is not an error: it gets `200` with an
   `orderCount` and `totalSpentCents` of 0 and a `lastOrderAt` of `null`.
6. The summary is for the back office only: the storefront's key gets `403`.
7. Add the endpoint to the endpoint table of `docs/api.md`, with its fields
   and who may call it (admin).
