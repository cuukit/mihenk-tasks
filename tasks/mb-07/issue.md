# Show refunds in the finance export

Now that refunds are recorded on orders (this needs the refunds from
"Partial refunds on orders"), finance wants to see them in
`GET /exports/orders.csv` instead of matching them up by hand.

## Acceptance criteria

- A `refunded` column: the sum of the order's refunds so far, as a decimal
  like the other amounts (`3.50`), `0.00` when there are none.
- A `net` column: `total` minus `refunded`, as a decimal.
- The existing columns stay as they are; finance's import reads columns by
  their header.
