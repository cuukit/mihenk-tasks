# Take a whole category off the storefront for a while

Every winter we stop selling the iced-coffee range, and every spring it comes
back. Today the back office has to archive each product of the category one
by one and recreate or reactivate them later, which loses track of what was
on sale before. We want to switch a category off and on instead: while it is
off, the storefront behaves as if its products were not for sale; the
products themselves stay as they are.

Please add `PATCH /categories/:id` for the back office, taking `{ active }`
(`true` or `false`) and returning the category.

## Requirements

1. Every category has an `active` field, which `POST /categories`,
   `GET /categories`, `GET /categories/:id` and `PATCH /categories/:id`
   return. It is `true` for a new category unless `POST /categories` is
   given `active: false`.
   Categories already in the store from before this change (stored without
   the field) count as active and are returned with `active: true`. An
   `active` that is not a boolean, on `POST` or `PATCH`, is a
   `400 VALIDATION_ERROR` whose `details` name `active`; `PATCH` on a category
   that does not exist is a `404`, and the storefront's key gets `403`.
2. `GET /products` leaves out the products of an inactive category, both
   without a filter and with `category=<its slug>`. Switching the category
   back on brings them back. Its products can still be read by id
   (`GET /products/:id`) and by slug (`GET /products/by-slug/:slug`), so
   links already sent out keep working.
3. `GET /catalog/summary` leaves an inactive category out of `categories`,
   and its products out of the top-level `productCount`.
4. The marketplace feed (`GET /feeds/catalog`) leaves out the products of an
   inactive category.
5. Switching a category off or on is a change of the catalog for the
   listings' ETag: a `GET /products` or `GET /catalog/summary` sent with an
   `If-None-Match` from before the change gets a `200` with the new listing
   and a new `ETag`, not a `304`.
6. The back office's low-stock report (`GET /reports/low-stock`) keeps
   listing the products of an inactive category: the stock is still ours to
   manage.
7. A product of an inactive category cannot be ordered: `POST /orders` and
   `POST /cart/quote` refuse it exactly as they refuse an inactive product
   (`422 UNKNOWN_PRODUCT`, with `details` naming the item's `productId`),
   and no stock is reserved.
8. Each `PATCH /categories/:id` appears in the audit history (`GET /audit`)
   as type `category.updated`, with the category's id as `subjectId` and
   the changed field with its new value as `data` (for example
   `{ "active": false }`); `GET /audit?type=category.updated` filters them.
9. Add the endpoint to the route table in the README, with who may call it
   (admin) and the field it takes (`active`).
