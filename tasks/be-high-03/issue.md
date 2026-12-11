# Cursor pagination for every list endpoint

Two integrations page through our lists while the data changes underneath
them: the marketplace feed syncs the whole catalog every hour, and the back
office's order export walks `GET /orders` page by page. With `page` numbers,
anything created or archived between two requests shifts the offsets, so they
get the same item twice or silently miss one. The feed missed a product for
three days last month because another one was archived while it was syncing.

We want cursor pagination on all list endpoints. `page` keeps working for now
so that current clients don't break; we'll remove it once everyone has moved.

## Acceptance criteria

- Every list endpoint (`GET /products`, `GET /categories`, `GET /customers`,
  `GET /orders`, `GET /coupons`) accepts an optional `cursor` query
  parameter, and every response from these endpoints includes `nextCursor`.
- `nextCursor` is an opaque string, or `null` when there are no more items
  after the ones returned (also when the returned items end exactly at the
  last one). Sending it back as `cursor`, with the same filters, returns the
  items that follow. `limit` works as today and may differ from one request
  to the next.
- Starting without `cursor` and following `nextCursor` until it is `null`
  returns every matching item exactly once, in the list's current order:
  products and categories by name, customers oldest first, orders newest
  first, coupons by code.
- Items created or archived between requests don't cause repeats or gaps:
  following the cursors never returns an item twice, and never skips an item
  that was in the list when the first page was fetched and still is.
  (Changing the field a list is sorted by, such as renaming a product, is out
  of scope.)
- A request with `cursor` answers `{ "items": [...], "limit": n, "total": n,
  "nextCursor": ... }`, where `total` is the number of items matching the
  filters. A request without `cursor` answers exactly as today (`items`,
  `page`, `limit`, `total`, `hasMore`) plus `nextCursor`, which points just
  after the returned page.
- `cursor` together with `page` is refused with `400 VALIDATION_ERROR` and a
  `details` entry with `field: "cursor"`.
- A malformed cursor (anything the API could not have produced) is refused
  with `400` and error code `INVALID_CURSOR`.
