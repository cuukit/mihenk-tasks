# Contributing

## Who owns what

Some parts of this repository are a contract with another team. Change them
the way that team expects; everything else is ours to change freely.

| Area | Owner | What it means for a change |
| --- | --- | --- |
| `src/api/types.ts`, `ApiClient` | Backend team (Priya Raman, #shop-api) | These mirror shop-api's published schema. Add a field, endpoint or client method only once shop-api serves it. The in-memory client behaves like the real API and gets no features of its own. |
| `src/content/legal/` | Legal (Dana Whitfield) | Wording approved by Legal, shown word for word. Do not edit it in passing (typos included); a change needs Dana's approval on the pull request. |
| `src/analytics/events.ts` | Data team (Lena Ko) | Dashboards read these names and fields. Never rename or remove an event or a field; adding new ones is fine. |
| `src/features/cart/totals.ts`, `src/features/checkout/` | Payments (Marco Bianchi) | What the shop shows must match what shop-api charges. Marco reviews every change here. |
| `package.json`, the lockfile, tool configs | Frontend lead (Kim Osei) | No new dependencies without an issue first; the bundle and the review load are both small on purpose. |

`npm run typecheck` and `npm test` pass before you open a pull request.

## Components

- One component per file, named export, file named after the component
  (`CartSummary.tsx` exports `CartSummary`). No default exports.
- Shared UI lives in `src/components/`; anything specific to one area lives in
  its `src/features/<area>/` folder. Move it to `components/` when a second
  feature needs it.
- Styles are plain CSS next to the component (`Table.css`), with BEM-ish class
  names (`cart-line__total`). No inline styles except for dynamic values.
- Pages get data through `useApi()` and `useAsync`; they never import a concrete
  client. Catalogue reads go through the cache that `AppProviders` puts in
  front of the client.
- Keep formatting out of state: store cents and ISO strings, format when
  rendering.
- Anything that depends on the current time reads `useClock()`, never
  `new Date()`, so tests can pin it.
- Forms: every control has a visible label (use `Field`), errors appear under
  the control, and a failed submit moves focus to the first invalid field.
- Interactive things are real buttons, links and form controls, so they work
  with the keyboard for free. Icon-only buttons get an `aria-label`.

## Tests

- Tests sit next to the code they cover: `Foo.tsx` → `Foo.test.tsx`.
- Page and flow tests render the whole app with `renderApp(path, { api, now })`
  from `src/test/renderApp.tsx` and drive it with `user` from user-event.
  `events` holds the analytics events the app sent.
- Query the way a person finds things: `getByRole` with the accessible name
  first, then `getByLabelText`, then `getByText`. Do not use test ids or class
  names.
- Use the in-memory API (`createMemoryClient`) with data from
  `src/test/factories.ts`; never hit the network.
- Use fake timers only where time is the point (debounce, toasts), and switch
  them back off in `afterEach`.
- When a requirement changes, change the test that pins the old behaviour in
  the same pull request; do not delete tests to get a green run.
