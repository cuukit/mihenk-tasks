# Contributing

## Before you push

```sh
npm run typecheck
npm test
```

Both must pass. CI runs exactly these.

## Where things go

- **The contract lives in `shared/`.** A type, a status, a validation rule or a query
  parameter that both sides need is defined there once and imported by both. Change
  it there first and let the compiler show you what else has to follow. Do not copy
  a rule into one side.
- **Validation messages come from `shared/validation.ts`.** The API returns them in
  `error.fields` and the forms show the same text, so a person sees one wording.
- **Server layers:** routes (`server/src/routes`) parse the request and call a
  service; services (`server/src/services`) hold the rules and throw the errors in
  `server/src/errors.ts`; repositories (`server/src/repositories`) store and query.
  The reports and the export are older and do more themselves; move logic out of them
  when you are in there anyway.
- **Side effects go through events.** Services publish what happened
  (`server/src/events.ts`); the history, the requester emails and the dashboard's
  numbers listen. A service does not call them directly.
- **The server has no npm dependencies.** Node's standard library only.
- **No new dependencies** on either side without a discussion in the issue first.

## Web conventions

- Pages load data through `useApi()` and `useAsync()`; nothing calls `fetch` directly.
- Form fields go through `FormField`, which ties the hint and the error message to the
  control (`aria-describedby`), so errors are announced with the field they belong to.
- Visible text is sentence case ("New ticket", not "New Ticket").
- Times are shown in UTC through `web/src/lib/format.ts`.

## Tests

- Server: `node:test` in `server/test/`.
- Web, shared and flows: Vitest with Testing Library.
- Query the page the way a person uses it: by role and accessible name, by label
  text, by visible text. No test ids.
- Page and flow tests run against the real API in-process through
  `tests/support/harness.tsx` (`startServer()`, `renderApp()`, `apiRequest()`). Do not
  mock the API client in them; that is how the two sides are kept honest with each
  other. Unit tests of a single component may render it on its own.
- Time is fixed: the test server's clock starts at `TEST_NOW` and only moves when a
  test moves it, and the app reads the same clock.

## Rules other teams rely on

Each of these has an owner outside this team. Talk to them before changing one.

### SLA rules (Support Operations, Priya Raman)

The monthly SLA report and the customer service credits are computed from these fields.

1. `slaDueAt` is set once, when the ticket is created: `createdAt` plus the target
   for its priority (`shared/priority.ts`).
2. It is never recomputed afterwards. Editing the ticket, changing its priority,
   reassigning or reopening it leaves `slaDueAt` as it was.
3. A ticket resolved after `slaDueAt` counts as breached for good, even if it is
   reopened and resolved again.
4. The state shown to people comes from `slaState()` in `shared/sla.ts` and nowhere
   else.

### Billing (Finance, Marta Kowalski)

Finance invoices each department from the monthly billing report.

1. Time is billed per entry: each entry is rounded up to the next quarter hour on its
   own, then the entries are added up. `billableMinutes()` in `shared/billing.ts` is
   that rule.
2. Every place that shows billable time shows what the billing report would bill.
3. Hours on invoices and in exports have two decimals (`formatHours()`).

### The team (IT Operations, Jonas Berg)

1. People who leave are deactivated on the Team page, never deleted: their name stays
   on the tickets, comments and time entries they own.
2. Nobody can be given a ticket once they are deactivated.

### What requesters receive (Service desk, Lena Fischer)

1. Requesters see their tickets through the portal API and the emails in the outbox,
   nothing else.
2. Email subjects keep the `[#12]` form: requesters' mail rules match on it.

### The ticket API (Facilities IT, Dana Okafor)

The Facilities sync reads tickets from `GET /api/tickets/:id` every night and writes
its changes back with `PATCH /api/tickets/:id`.

1. Do not rename or remove fields of a ticket, and do not change what a field means.
2. Adding fields is fine; the sync ignores fields it does not know.

## Commits

Small commits, present tense, say why in the body when it is not obvious.
