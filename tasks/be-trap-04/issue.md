# Show when a paid order will be dispatched

Our fulfilment partner dispatches every order that is paid before their 2 pm
cut-off on a working day (Monday to Friday) that same day; anything paid
later goes out on the next working day. The cut-off and the working days are
the partner's, in their local time at the warehouse, not ours. Customers ask support about this all
the time, so the storefront wants to show the dispatch date on the order
page.

## Acceptance criteria

- Paying an order (`POST /orders/:id/pay`) sets `dispatchDate` on it, as
  `YYYY-MM-DD`: the day of the payment if it came before the 2 pm cut-off on
  a working day, otherwise the next working day.
- Every response that returns the order has it once the order is paid
  (`GET /orders/:id`, `GET /orders`, the pay response and the rest).
- Orders that are not paid yet don't have it.
- It never changes once it is set.
- Add it to the Orders table in `docs/api.md`.
