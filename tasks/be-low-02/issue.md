# Filter products by price range

The storefront is adding a price slider to the catalog ("$10 – $25"). Today it
loads every product and filters in the browser, which breaks pagination: a
page can come back with two matching products out of twenty. We'd like
`GET /products` to do the filtering.

## Acceptance criteria

- `GET /products` accepts two new optional query parameters, `minPriceCents`
  and `maxPriceCents`, in cents like `priceCents`. Only products whose
  `priceCents` is within the range are returned; both ends are inclusive.
  Either parameter can be used alone.
- The price filter combines with the existing `category` and `q` filters and
  with pagination: `total` is the number of products matching all filters,
  and pages are cut from the filtered list.
- A value that is not a whole number of cents greater than or equal to 0
  (for example `abc`, `-1` or `9.99`) is refused with `400 VALIDATION_ERROR`
  and a `details` entry whose `field` is the parameter's name.
- `minPriceCents` greater than `maxPriceCents` is refused with
  `400 VALIDATION_ERROR` and a `details` entry with `field: "minPriceCents"`.
  Equal values are fine.
- Without the new parameters the endpoint behaves exactly as today.
