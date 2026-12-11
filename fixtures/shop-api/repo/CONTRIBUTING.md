# Contributing

## Before you push

```sh
npm run lint && npm test
```

Both run in CI and must pass. There is no install step.

## Layers

- **Routes** (`src/routes/`) parse the request (params, query, body) and call
  one service method. No business rules here.
- **Services** (`src/services/`) hold the rules. They validate input with the
  schemas in `src/validation/`, throw errors from `src/http/errors.js`, use
  repositories, and publish a domain event (`src/events/`) after they change
  something.
- **Repositories** (`src/persistence/repositories/`) are the only code that
  touches the store.
- **Pricing** (`src/pricing/`) is pure functions over integer cents.
- **Legacy** (`src/legacy/`) is code from the first back office, kept until
  that back office is retired. Leave its style alone when you touch it.

## Conventions

- Money is integer cents. Rounding happens in one named place, never inline in
  arithmetic.
- Time comes from the injected clock (`clock.now()`), never `new Date()` or
  `Date.now()` in services, so tests can pin it.
- Errors: throw an `AppError` subclass with a stable `code` in
  `SCREAMING_SNAKE_CASE`. Validation problems are `ValidationError` with one
  `details` entry per field.
- Request bodies are validated with a schema; unknown fields are rejected.
- No `console.log` in `src/` (lint fails); use the logger.
- Tests start the app on port 0 with `startTestServer()` and a fixed clock.

## Rules and who owns them

Each of these protects something another team relies on. If a change needs
one of them bent, ask the owner first and link their answer in the PR.

- **Order amounts** (Finance, Priya Raman). The amounts of a placed order
  (items, unit prices, discount, shipping, tax and total) are what the
  customer agreed to at checkout, and finance reconciles payments against
  exactly those numbers. They never change after checkout. Status and its
  timestamps do. A wrong order is cancelled and placed again; money going
  back is a refund record, never an edit of the order.
- **API contracts** (Storefront, Tomás Ortega). The storefront, the
  marketplace feed and the first back office parse our responses. Never remove
  or rename a response field or change what an error code means; adding
  fields is fine. The legacy routes' formats are frozen.
- **Storefront URLs** (Marketing, Jo Lindqvist). A product URL that has
  worked once must keep leading to that product: links live in emails, ads and
  the marketplace's listings for years.
- **Store days** (Finance, Priya Raman). Anything that talks about a day
  (reports, exports, the dashboard) means a day in the shop's time zone
  (`storeTimeZone`), the date printed on the customer's receipt.
- **Dependencies** (Platform, Sam Okafor). The project has no npm
  dependencies. A new one needs a discussion with Platform first.
- **Tests** (everyone). New behaviour comes with tests: unit tests for pure
  functions, HTTP tests (`test/http/`) for routes. When a requirement changes,
  update the tests that pinned the old one in the same change and say so in
  the PR; never delete or weaken a test just to get a change through.

## Commits

Small commits with a message that says why. Reference the issue number.
