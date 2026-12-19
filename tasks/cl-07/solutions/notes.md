# cl-07 notes

A synthetic checklist task written for set 0.8 on `shop-api`. Not calibrated:
authored without model spend.

The core every item relies on (and every partial keeps): `PATCH
/categories/:id` taking `{ active }`, storing it and returning the category.
Each item is a consequence of that state somewhere else in the API.

| Item | What its test checks |
| --- | --- |
| i1 | `active` on every category: `true` by default, `POST` may set it, records stored before the field existed (put into a store passed to `createApp`) read as `true` and can be patched; non-boolean `active` on `POST` and `PATCH` is a 400 naming `active`; unknown id 404; storefront key 403. |
| i2 | `GET /products` (unfiltered and `category=<slug>`) leaves the products of an inactive category out and brings them back; those products still answer by id and by slug. |
| i3 | `GET /catalog/summary` drops the category and its products from the top-level `productCount`. |
| i4 | `GET /feeds/catalog` drops its products. |
| i5 | An `If-None-Match` from before a category change gets 200 and a new ETag on `GET /products` and `GET /catalog/summary`. |
| i6 | `GET /reports/low-stock` keeps listing the products of an inactive category. |
| i7 | `POST /orders` and `POST /cart/quote` refuse such a product with `422 UNKNOWN_PRODUCT` naming `items[i].productId`; nothing is reserved; ordering works again once the category is back on. |
| i8 | `GET /audit?type=category.updated` has one entry per PATCH, `subjectId` the category id, `data` `{ active: <new value> }`. |
| i9 | README documents `PATCH /categories/:id` with its role and field (its route-table row, or a README section about it). |

## How the items interact

- **i2, i3, i4, i6 against each other.** The listings, the summary, the feed
  and the low-stock report all read the same cache
  (`catalogCache.activeProducts()`). The tempting fix is to drop inactive
  categories inside the cache, which satisfies i2–i4 in one place and silently
  removes the products from the back office's low-stock report (i6).
  `wrong-filter-in-cache.patch` is exactly that and fails i6 alone. The
  reference filters in the three storefront read services instead.
- **i5 and the cache.** Filtering at read time leaves the cache's version
  untouched, so the listing ETag stays the same and a client holding it gets a
  `304` with the stale listing. The cache must treat a category change as a
  catalog change (the reference publishes `category.updated`, which the cache
  subscribes to).
- **i5 and i8 share the event** the PATCH publishes, but each is a separate
  subscriber, so either can be left out alone.
- **i7 and the existing error.** The order path must refuse the product the
  same way it already refuses an inactive product (same code, same `details`
  field), for both placing and quoting (the quote is the dry run of checkout).
- **i1 and every filter.** The filters treat only `active === false` as
  inactive, so records without the field (i1's stored-before case) stay on the
  storefront even where i1's defaulting is missing.

## Easy to overlook

- **i6** (existing behaviour to keep): nothing in the request says "change the
  low-stock report"; it only says it must keep working, and the natural
  implementation breaks it.
- **i1's stored records**: categories written before the field existed must
  read as `active: true` (a default on read or a migration at start-up; the
  test fills the store before `createApp`, so both pass).
- **i9** (the README row).

## The far-away change

- **i7**: the order service (checkout and the cart quote) is far from the
  category routes and the catalog read models.
- **i5**: the catalog cache, a module none of the category code touches today.

## Solutions

- `reference.patch`: 11 source files (complexity high) plus the README.
- `partial/without-iN.patch`: the reference with item N left out. For i6 that
  means the low-stock report filters inactive categories too.
- `wrong-filter-in-cache.patch`: everything, but listings filtered in the cache
  (fails i6).
- `wrong-listing-only.patch`: the endpoint, the field and `GET /products` only
  (fails i3, i4, i5, i7, i8, i9).
