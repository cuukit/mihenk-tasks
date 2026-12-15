# Product search misses SKUs and is case-sensitive

The storefront's search box calls `GET /products?q=...`, and two things
about it annoy customers and the shop staff alike:

- It only matches the product name, and only with the exact capitalization:
  `tea` doesn't find "Green Tea". Searching should ignore case.
- Staff search by SKU all the time (`TEA-GRN`, or just part of it), which
  finds nothing. `q` should match part of the name or part of the SKU.

While we're at it, the storefront wants a "only show what's in stock"
toggle: `GET /products?inStock=true` should return only products with
something available to order (`available` above 0, as
`GET /products/:id/stock` reports it). It combines with `q`. Without the
parameter, nothing changes.

Leading and trailing spaces in `q` should be ignored; an empty `q` means no
filter, as now.
