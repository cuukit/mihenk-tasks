# Contributing

## Before you push

```sh
npm run lint && npm test
```

Both run in CI and must pass. There is no install step.

## Layers

- **Routes** (`src/routes/`) parse the request (params, query, body), call one
  service method and shape the answer. Orders always go out through
  `src/serializers/order.js`.
- **Services** (`src/services/`) hold the rules. They validate input with the
  schemas in `src/validation/`, throw errors from `src/http/errors.js` and use
  repositories.
- **Orders** (`src/orders/`): the lifecycle table (which status may follow
  which) and the risk score.
- **Repositories** (`src/persistence/repositories/`) are the only code that
  touches the store.
- **Exports** (`src/exports/`) are the files finance downloads.

## Conventions

- Money is integer cents. Turning cents into text happens in
  `src/util/money.js`, nowhere else.
- Time comes from the injected clock (`clock.now()`), never `new Date()` or
  `Date.now()` in services, so tests can pin it.
- Errors: throw an `AppError` subclass with a stable `code` in
  `SCREAMING_SNAKE_CASE`. Validation problems are `ValidationError` with one
  `details` entry per field.
- Request bodies are validated with a schema; unknown fields are rejected.
- No `console.log` in `src/` (lint fails).
- Tests start the app on port 0 with `startTestServer()` and a fixed clock.
