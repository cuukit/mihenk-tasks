# shop-ledger API

Every endpoint but `/health` needs an `X-API-Key` header. "Admin" endpoints
need the back office's key; the storefront's key gets `403`.

Errors look like `{ "error": { "code": "...", "message": "...", "details": [...] } }`.

## Endpoints

| Method and path | Who | What |
| --- | --- | --- |
| `GET /health` | anyone | liveness |
| `GET /products?q=` | storefront | active products, paginated (`page`, `limit`) |
| `GET /products/:id` | storefront | one product |
| `POST /products` | admin | create (`sku`, `name`, `priceCents`, `initialStock`) |
| `PATCH /products/:id` | admin | rename, reprice, (de)activate |
| `GET /products/:id/stock` | storefront | `{ onHand, reserved, available }` |
| `PUT /products/:id/stock` | admin | set `onHand` after a count |
| `GET /orders?status=&customerEmail=` | storefront | orders, newest first, paginated |
| `GET /orders/:id` | storefront | one order |
| `POST /orders` | storefront | place an order (`customerEmail`, `items: [{ productId, quantity }]`); reserves stock |
| `POST /orders/:id/pay` | storefront | record the payment (`paymentRef`); the stock leaves the warehouse |
| `POST /orders/:id/cancel` | storefront | cancel a pending order; its reservation is released |
| `POST /orders/:id/ship` | admin | `trackingNumber` |
| `POST /orders/:id/deliver` | admin | the carrier confirmed delivery |
| `PATCH /orders/:id/note` | admin | the back office's `internalNote` |
| `GET /exports/orders.csv` | admin | the finance export, oldest order first |

Order statuses: `pending` -> `paid` -> `shipped` -> `delivered`; `pending` ->
`cancelled`. A change the lifecycle does not allow is `409 INVALID_TRANSITION`.

## Orders

What an order response contains:

| Field | Type | Meaning |
| --- | --- | --- |
| `id` | string | |
| `customerEmail` | string | as the customer typed it |
| `status` | string | see the lifecycle above |
| `items` | array | `{ productId, sku, name, quantity, unitPriceCents, lineTotalCents }` |
| `itemCount` | integer | units across all items |
| `subtotalCents` | integer | merchandise |
| `shippingCents` | integer | free from 50.00 of merchandise |
| `taxCents` | integer | on merchandise only |
| `totalCents` | integer | subtotal + shipping + tax |
| `createdAt`, `updatedAt` | ISO date-time | |
| `paidAt` | ISO date-time | once paid |
| `shippedAt`, `trackingNumber` | | once shipped |
| `deliveredAt` | ISO date-time | once delivered |
| `cancelledAt`, `cancelledBy` | | once cancelled; `cancelledBy` is the API client |

## Finance export

`GET /exports/orders.csv`: CSV with a header row, CRLF line ends, one row per
order. Amounts are decimals (`12.34`). Finance maps columns by header.

Columns: `order_id`, `created_at`, `status`, `customer_email`, `items`,
`subtotal`, `total`.
