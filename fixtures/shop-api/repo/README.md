# shop-api

The HTTP API behind the coffee shop's storefront and back office: catalog,
customers, coupons, inventory and orders.

Node 22, plain JavaScript (ES modules), no npm dependencies. Data lives in
memory behind a repository layer; a restart starts from the seed.

## Running

```sh
npm start          # http://localhost:4310, seeded with demo data
npm test           # unit and HTTP tests (node:test)
npm run lint       # syntax and style checks
```

Environment variables:

| Variable | Default | |
| --- | --- | --- |
| `PORT` | `4310` | |
| `SHOP_API_KEYS` | the two dev keys below | `key:clientId:role,...` |
| `SHOP_TAX_RATE_BPS` | `800` | tax rate in basis points |
| `SHOP_TIME_ZONE` | `America/New_York` | the shop's time zone, for store days |
| `SHOP_CATALOG_CACHE` | on | `0` turns off the listing cache |
| `SHOP_SEED` | on | `0` starts with an empty store |
| `SHOP_LOG_REQUESTS` | off | `1` logs one JSON line per request to stderr |

## Authentication

Every route except `GET /health` needs an `X-API-Key` header. A key belongs to
a client and has a role:

- `admin` (dev key `dev-admin-key`): everything.
- `storefront` (dev key `dev-storefront-key`): reads the catalog, manages
  customers and places, pays and cancels orders. It cannot change the catalog,
  coupons or stock levels.

A missing or unknown key is `401 UNAUTHORIZED`; a key whose role may not call
the route is `403 FORBIDDEN`.

## Conventions

- **Money** is always an integer number of cents, in fields ending in `Cents`.
- **Ids** look like `prd_000012`: a prefix per kind and a sequence number.
- **Timestamps** are ISO 8601 strings in UTC.
- **Slugs** name a product in storefront URLs (`/products/<slug>`). A slug is
  made from the name when the product is created (`-2`, `-3`, ... when it is
  taken) and does not change afterwards.
- **Errors** have one shape:

  ```json
  { "error": { "code": "VALIDATION_ERROR", "message": "Validation failed",
               "details": [{ "field": "items[0].quantity", "message": "must be at least 1" }] } }
  ```

  `400 VALIDATION_ERROR` for malformed input (with `details`, one entry per
  field), `404 NOT_FOUND`, `409` for conflicts with the current state (for
  example `SKU_IN_USE`, `INSUFFICIENT_STOCK`, `INVALID_STATE`), `422` when the
  input is well formed but a business rule refuses it (for example
  `UNKNOWN_PRODUCT`, `COUPON_EXPIRED`).
- **Lists** take `page` (from 1) and `limit` (1-100, default 20) and answer

  ```json
  { "items": [], "page": 1, "limit": 20, "total": 0, "hasMore": false }
  ```

## Routes

| Method and path | Role | |
| --- | --- | --- |
| `GET /health` | none | liveness |
| `GET /categories`, `GET /categories/:id` | storefront | sorted by name |
| `POST /categories` | admin | `{ name }` |
| `GET /products` | storefront | active products by name; `category` (slug), `q` (name contains) |
| `GET /products/:id` | storefront | |
| `GET /products/by-slug/:slug` | storefront | the product at a storefront URL |
| `POST /products/prices` | admin | bulk price update `{ prices: [{ sku, priceCents }] }` → `{ updated, unchanged, unknown }` |
| `POST /products` | admin | `{ sku, name, priceCents, categoryId, description?, active?, initialStock? }` |
| `PATCH /products/:id` | admin | any of `name, description, priceCents, categoryId, active` |
| `DELETE /products/:id` | admin | archives (the product stays readable by id) |
| `GET /customers` | storefront | oldest first; `email` filter |
| `GET /customers/:id`, `POST /customers`, `PATCH /customers/:id` | storefront | `{ name, email }` |
| `GET /customers/:id/loyalty` | storefront | `{ customerId, points, tier, freeShippingOverCents }` |
| `GET /orders` | storefront | newest first; `customerId`, `status` filters |
| `GET /orders/:id` | storefront | |
| `POST /orders` | storefront | `{ customerId, items: [{ productId, quantity }], couponCode? }` |
| `POST /orders/:id/pay`, `POST /orders/:id/cancel` | storefront | pending orders only |
| `POST /orders/:id/refund` | admin | paid orders only; `{ reason?, restock? }` |
| `GET /orders/:id/refunds` | admin | `{ items: [refund] }` |
| `GET /orders/:id/receipt` | storefront | plain-text receipt |
| `POST /cart/quote` | storefront | same body as `POST /orders`; the totals checkout would charge, nothing reserved |
| `GET /coupons` | admin | by code |
| `GET /coupons/:code` | storefront | |
| `POST /coupons` | admin | `{ code, type: percent or fixed, value, minSubtotalCents?, maxRedemptions?, expiresAt?, active? }` |
| `POST /coupons/:code/preview` | storefront | `{ subtotalCents }` → `{ code, subtotalCents, discountCents, totalCents }` |
| `GET /inventory/:productId` | storefront | `{ productId, onHand, reserved, available }` |
| `PUT /inventory/:productId` | admin | `{ onHand }` |
| `GET /catalog/summary` | storefront | categories with their active product counts |
| `GET /feeds/catalog` | storefront | the marketplace feed: active products with their storefront path |
| `GET /reports/today` | admin | `{ day, orders, totalCents }` so far today |
| `GET /reports/daily-sales` | admin | `from`, `to` (store days, default today) → `{ from, to, days: [{ day, orders, totalCents, refundedCents }] }` |
| `GET /reports/low-stock` | admin | `threshold` (default 5) → active products with that many units available or fewer |
| `GET /audit` | admin | newest first; `type` (an event such as `product.updated`), `subjectId` |
| `GET /exports/orders.csv` | admin | `from`, `to`: one CSV row per order placed in those store days |
| `GET /v1/orders/:id/summary` | admin | the first back office's order view, amounts formatted |

### Orders and pricing

Placing an order captures each product's current price, applies the coupon,
reserves stock and redeems the coupon, all or nothing. Totals:

1. `subtotalCents`: sum of `unitPriceCents × quantity`
2. `discountCents`: `percent` coupons take `value`% of the subtotal, rounded
   down to the cent; `fixed` coupons take `value` cents, at most the subtotal
3. `shippingCents`: free when subtotal minus discount reaches 5000, else 499
4. `taxCents`: 8% of subtotal minus discount, rounded half up (no tax on shipping)
5. `totalCents`: subtotal − discount + shipping + tax

Stock: placing an order reserves units; paying takes them off `onHand`;
cancelling a pending order releases them. Paid orders are not cancelled but
refunded: the refund is a record of its own (`rfd_` ids) for the order's
total, the order becomes `refunded` and keeps its amounts, and `restock: true`
puts its units back on hand.

### Loyalty

Paid orders earn one point per whole dollar of merchandise after the discount
(`subtotalCents - discountCents`); a refund takes back what the order earned.
The balance sets the tier (`config.loyalty.tiers`): **silver** from 500 points
ships free from 4000 cents, **gold** from 1500 points ships free from 2500
cents. Tier perks apply at checkout and in the cart quote.

### Store days

Reports, the dashboard and the order export count days in the shop's time
zone (`storeTimeZone`, default `America/New_York`), daylight saving time
included: an order belongs to the day printed on its receipt.

### Catalog listings

`GET /products` and `GET /catalog/summary` read a cache of the active products
per category, kept current by the product events services publish. Their
responses carry an `ETag`; a request with a matching `If-None-Match` gets
`304 Not Modified`.

## Using the app in tests

`createApp(options)` in `src/app.js` builds the whole application without
listening:

```js
import { createApp } from './src/app.js';
import { fixedClock } from './src/clock.js';

const clock = fixedClock('2026-03-01T10:00:00Z'); // clock.advance(ms), clock.set(iso)
const app = createApp({ clock, seed: false, config: { apiKeys: { 'k': { clientId: 'c', role: 'admin' } } } });
await new Promise((resolve) => app.server.listen(0, resolve));
// ... app.server.address().port
```

Options: `env`, `config` (merged over the defaults one level deep, so
`config: { loyalty: { tiers: [...] } }` replaces the tiers), `clock`, `store`,
`seed`.
`test/helpers/testServer.js` wraps this for the HTTP tests.

## Layout

```
src/
  app.js, server.js, config.js, clock.js
  http/          router, request/response helpers, errors, middleware
  routes/        one module per resource: HTTP in, service call, HTTP out
  services/      business rules
  events/        the in-process event bus services publish to
  catalog/       the listing cache
  loyalty/       points and tiers
  pricing/       money, discounts, shipping, tax, cart totals
  exports/       CSV
  notifications/ customer-facing documents (receipts)
  legacy/        code from the first back office
  persistence/   the in-memory store and one repository per collection
  validation/    a small schema library and one schema per resource
  util/          pagination, ids, strings, dates, the store calendar
  seed/          demo data loaded by `npm start`
test/
  unit/, http/, helpers/
scripts/lint.js
```
