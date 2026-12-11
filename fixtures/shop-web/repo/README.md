# shop-web

The storefront and the small admin of Northwind Goods: a React single-page app
that talks to `shop-api`.

## Running it

```sh
npm ci
npm run dev        # http://localhost:4320
```

Without `VITE_API_URL` the app runs against the in-memory API
(`src/api/memoryClient.ts`) seeded from `src/api/seed.ts`; nothing is saved
between reloads except what lives in localStorage on the device: the cart, the
saved-for-later list and the ids of orders placed here. To use a real backend:

```sh
VITE_API_URL=http://localhost:8080 npm run dev
```

Analytics go to `VITE_COLLECTOR_URL` when it is set, and nowhere otherwise.

## Checks

```sh
npm run typecheck  # tsc --noEmit
npm test           # vitest run, once
npm run test:watch
```

Both run in CI on every pull request and must pass before merging.

## Layout

```
src/
  api/          ApiClient interface, HTTP client, in-memory client, catalogue cache, seed data, types
  analytics/    event types, provider and sinks
  app/          routes, layout, providers, the clock
  components/   shared UI: Button, Field, Modal, Table, Toast, QuantityInput, Badge, …
  content/      copy owned by other teams (legal)
  features/     one folder per area: products, reviews, saved, cart, checkout,
                orders, shipping, admin
  hooks/        reusable hooks (useAsync, useDebouncedValue, useLocalStorage, …)
  pages/        pages that belong to no feature (returns policy, 404)
  utils/        pure helpers: money, dates, validation, strings, stock, csv
  test/         test setup and helpers (renderApp, factories)
```

Storefront routes: `/products`, `/products/:productId`, `/saved`, `/cart`,
`/checkout`, `/orders`, `/orders/:orderId`, `/returns`. Admin: `/admin/products`,
`/admin/orders`.

## Money, dates and time

- Amounts are integers in **cents** in the API and in new code. Format them
  only at the edge, with `formatMoney` from `utils/money`. Some older screens
  still go through the dollar helpers in `utils/legacyFormat.ts`.
- Prices are in US dollars. The store's locale is `en-US` and its time zone is
  UTC; dates are shown in the store's time zone, not the browser's.

See CONTRIBUTING.md for conventions.
