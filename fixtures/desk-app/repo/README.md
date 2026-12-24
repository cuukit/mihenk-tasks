# Desk

A small help desk for an internal IT team: people report problems as tickets, agents
pick them up, talk them through in comments, log the time they spend and resolve them
within an SLA target. Requesters follow their tickets on the portal and by email; Finance
bills the logged time to departments every month.

The repository holds both sides of the product:

| Folder | What lives there |
| --- | --- |
| `shared/` | The contract: types, status workflow, SLA and billing rules, validation, list query format. |
| `server/` | The JSON API. Plain Node (`node:http`), no npm dependencies, in-memory storage. |
| `server/src/reports/` | The monthly reports. Older code that reads the tables directly. |
| `server/src/portal/` | What requesters see on the portal (the portal itself is another project). |
| `web/` | The React app (Vite, TypeScript). |
| `tests/` | Flow tests that drive the app against the real API, plus the test harness. |

## Getting started

Node 22.12 or newer.

```sh
npm ci
npm run dev        # app and API on http://localhost:4330, with demo data
PORT=5000 npm run dev
```

| Command | |
| --- | --- |
| `npm run dev` | Vite dev server with the API mounted under `/api` |
| `npm run start:api` | the API alone on `PORT` (default 4331) |
| `npm test` | server tests (`node:test`), then web, shared and flow tests (Vitest) |
| `npm run typecheck` | TypeScript over everything |
| `npm run build` | production build of the web app into `dist/` |

The dev server answers API calls after a short delay, about what the office sees; set
`DESK_API_DELAY_MS=0` to turn it off. Playwright is installed for scripts that drive the
app in a browser; there is no end-to-end suite yet.

Data lives in memory and is reset on every start. The demo data is dated relative to
the start time, so there are always tickets on track and tickets past their target.

There is no sign-in yet. The web app acts as Ada Lovelace (`u1`) and sends her id in
the `X-User-Id` header; the API uses it as the author of comments and time entries and
as the actor in a ticket's history.

Nothing is emailed from here. Replies and resolutions are queued in the outbox
(`/outbox` in the app), which the mailer in production sends.

## API

All bodies are JSON. Errors look like this:

```json
{ "error": { "code": "validation_failed", "message": "Some fields are not valid.", "fields": { "title": "Title is required." } } }
```

| Code | Status | When |
| --- | --- | --- |
| `bad_request` | 400 | the body is not JSON, wrong method |
| `validation_failed` | 400 | a field is not valid; `fields` holds one message per field |
| `unauthenticated` | 401 | no known `X-User-Id` where an author is needed |
| `forbidden` | 403 | the acting user may not do this (someone else's time entry) |
| `not_found` | 404 | no such ticket or route |
| `invalid_transition` | 409 | the status workflow does not allow the move |
| `internal_error` | 500 | a bug |

| Route | |
| --- | --- |
| `GET /api/tickets` | a page of tickets (without descriptions), see below |
| `POST /api/tickets` | create: `title`, `description`, `requester`, `priority`, optional `assigneeId`, `labels` → 201 |
| `GET /api/tickets/:id` | one ticket |
| `PATCH /api/tickets/:id` | change any of the create fields, and `status` |
| `GET /api/tickets/:id/comments` | comments, oldest first |
| `POST /api/tickets/:id/comments` | `{ "body": "..." }` as the `X-User-Id` user → 201 |
| `GET /api/tickets/:id/activity` | the ticket's history, oldest first |
| `GET /api/tickets/:id/time` | `{ "entries": [...], "totalMinutes": 95 }` |
| `POST /api/tickets/:id/time` | `{ "duration": "1h 30m", "date": "2026-03-09", "note": "..." }` as the `X-User-Id` user → 201; `date` defaults to today |
| `DELETE /api/tickets/:id/time/:entryId` | remove one of your own entries → 204 |
| `GET /api/tickets/export.csv` | the list as CSV: same filters and `sort` as `GET /api/tickets`, every page |
| `GET /api/users` | the team, including people who left (`active: false`) |
| `PATCH /api/users/:id` | `{ "active": false }` when someone leaves |
| `GET /api/labels` | labels in use, sorted |
| `GET /api/summary` | the dashboard's counts of tickets that are not done |
| `GET /api/outbox` | emails queued for requesters, newest first; `ticketId` narrows it |
| `GET /api/reports/sla?month=2026-03` | met and breached targets of the tickets resolved in a month |
| `GET /api/reports/billing?month=2026-03` | billable time per ticket in a month |
| `GET /api/reports/workload?month=2026-03` | open tickets and logged time per active person |
| `GET /api/portal/tickets/:id` | the ticket as its requester sees it, with the time billed so far; needs `X-Requester-Email` |
| `POST /api/portal/tickets/:id/reopen` | the requester reopens a resolved or closed ticket |
| `GET /api/health` | `{ "ok": true }` |

`GET /api/tickets` takes `status`, `priority`, `assignee` (a user id, or `none`),
`label`, `q` (text in the title or description), `sort` (`newest`, `oldest`,
`updated`, `sla`), `page` and `pageSize` (1–100, default 20), and answers
`{ "items": [...], "page": 1, "pageSize": 20, "total": 24 }`.

### Statuses

`open` → `in_progress` → `resolved` → `closed`, with these moves allowed
(`shared/status.ts`):

| From | To |
| --- | --- |
| open | in_progress, resolved, closed |
| in_progress | open, resolved, closed |
| resolved | open, closed |
| closed | open |

### SLA

Every ticket must be resolved within a target that depends on its priority: urgent 4
hours, high 8, normal 24, low 72. See "SLA rules" in [CONTRIBUTING.md](CONTRIBUTING.md).

### Emails to requesters

The requester gets an email for every reply on their ticket (`Re: [#12] Title`) and
one when it is resolved (`Resolved: [#12] Title`), which quotes the latest reply.

### Time and billing

Agents log the time they spend on a ticket. Finance bills it to the requester's
department from the monthly billing report; see "Billing" in
[CONTRIBUTING.md](CONTRIBUTING.md).
