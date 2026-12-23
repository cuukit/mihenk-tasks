# shop-web

The storefront and the small admin of Northwind Goods: a React single-page app
that talks to `shop-api`.

## Running it

```sh
npm ci
npm run dev        # http://localhost:4320
PORT=5000 npm run dev
```

Without `VITE_API_URL` the app talks to the API the dev server carries under
`/api` (`dev/api.ts`): the in-memory client (`src/api/memoryClient.ts`) behind
shop-api's routes, seeded from `src/api/seed.ts` and reset when the server
starts. It answers after a short delay, about what shoppers get; set
`API_DELAY_MS=0` to turn it off. The cart, the saved-for-later list and the ids
of orders placed here live in localStorage on the device. To use a real backend:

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

Both run in CI on every pull request and must pass before merging. Playwright is
installed for scripts that drive the app in a browser; there is no end-to-end
suite yet.

## Layout

```
dev/            what only the dev server uses: its API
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
