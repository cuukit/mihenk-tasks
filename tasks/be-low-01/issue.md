# List endpoints report another page when there is none

The storefront's category page loads products with infinite scroll: it keeps
asking for the next page while the response says `hasMore: true`. For some
categories it makes one extra request after the last product and gets back an
empty page. We noticed it on "Coffee" when it had exactly 20 products, and the
back office sees the same thing in the order list: the "Next" button is
enabled on what is really the last page and leads to an empty one.

It isn't specific to products; every list in the API seems to do it.

## Acceptance criteria

- On every list endpoint (`GET /products`, `GET /categories`, `GET /customers`,
  `GET /orders`, `GET /coupons`), `hasMore` is `true` if and only if at least
  one more matching item exists after the returned page.
- That also holds for an empty list and for a `page` past the end.
- Filters are respected: `hasMore` is about the items matching the request's
  filters, not the whole collection.
- `items`, `page`, `limit` and `total` are unchanged.
