# cl-09: grading notes

A checklist task (Mihenk's docs/checklist.md) of nine items on desk:
non-billable time entries, across `shared/`, the server (time API, the
billing report, the portal, the demo data) and the web app (the ticket
page's time log). Synthetic, written for set 0.8; not calibrated (authored
without model spend).

The reference changes 11 source files (high): `shared/types.ts`,
`shared/validation.ts`, `shared/billing.ts`, the time service, route and
repository (with its type), the billing report, the portal service, the
seed and `web/src/components/TimeLog.tsx`; plus the README.

## Finance's rules (CONTRIBUTING.md, "Billing")

The issue keeps them, and the reference respects them:

1. Per-entry rounding stays in `billableMinutes()` (shared), which now
   skips entries with `billable: false`; the report keeps calling it. i2's
   first test (20m + 20m billable, 50m not) wants 60, so a report that adds
   the billable minutes and rounds once (45) fails. The repository's own
   report test pins the same rule for billable time.
2. "Every place that shows billable time shows what the billing report
   would bill": the portal (i4) and the ticket page (i6) leave non-billable
   time out, like the report.
3. Hours formatting is untouched.

How the portal and the ticket page round the time they add up is outside
this task: every billable amount its tests compare there is a multiple of
15 minutes, where rounding each entry and rounding the sum agree, and the
reference only filters the entries those figures add up, leaving their
rounding as it is.

## Items

- **i1, the flag on the API.** `POST /api/tickets/:id/time` takes
  `billable`; absent means `true`; the POST answer and `GET .../time` carry
  it; anything but a boolean is `validation_failed` with `Billable must be
  true or false.` under `billable`. Storing `false` when given is shared
  ground every other item relies on, so it is kept in every partial;
  `without-i1` drops the default and the validation message.
- **i2, the billing report bills billable entries only**, each rounded on
  its own (Finance rule 1), `totalBillableMinutes` the sum of the rows.
  The report lives in `server/src/reports/`, the older code that reads the
  tables directly (the far-away change on the server side).
- **i3, no zero rows.** A ticket whose month is all non-billable time has
  no row; time of another month does not keep it in. Interacts with i2: a
  report that filters inside `billableMinutes()` but still groups every
  entry produces exactly the `0` row this item forbids.
- **i4, the portal.** `billableMinutes` of the portal view leaves
  non-billable entries out (`server/src/portal/`, another old module with
  its own rounding).
- **i5, the form.** A `Billable` checkbox, ticked by default; unticked logs
  `billable: false`; ticked again after logging. The other side of the
  fullstack change.
- **i6, the list.** `Not billable` on a non-billable entry, and the
  `Billable:` figure without it (`Total:` unchanged). Interacts with the
  existing ticket-page test, which logs entries with no flag in the form
  and expects them billable.
- **i7, PATCH an entry's flag.** Owner only (`403 forbidden` for others,
  the rule of DELETE), `404` for an entry of another ticket or none,
  answers the updated entry.
- **i8, existing data (the easy one to overlook).** The demo data's entries
  come back `billable: true` and are still billed by the report. A tool
  that makes the field optional and never touches `seed.ts` returns them
  without the flag; one that then bills `billable === true` drops them from
  the invoice (`wrong-optional-flag.patch`). Only a typecheck with a
  required field points at the seed.
- **i9, the README.** The `PATCH /api/tickets/:id/time/:entryId` row in the
  route table, and `billable` in the `POST /api/tickets/:id/time` row or in
  the "Time and billing" section.

The item tests are Vitest files under `tests/items/` (the fixture's
`test_files` runs them one item at a time; `grade.hidden` runs the whole
folder); API items go through `tests/support/harness.tsx`, the page items
render the app against the in-process API. `i9` reads the README and runs in
Vitest's node environment.

## Separability

Shared ground kept by every partial: the `billable` field on the type,
storing it when given, the repository's `update`, and the service's
`update`. Each partial removes only its item's code: the default and the
validation message (i1), the report's use of the flag (i2), the zero-row
skip (i3), the portal filter (i4), the checkbox (i5), the marking and the
figure (i6), the PATCH route (i7), the seed's flag (i8, kept type-correct
with a cast), the README (i9). Every partial typechecks.

## Wrong solutions

- `wrong-billing-untouched.patch`: the flag, the form, the list, the PATCH
  and the seed, but nothing that bills changed. Fails i2, i3 and i4.
- `wrong-optional-flag.patch`: `billable?: boolean`, the seed untouched,
  and the report and the portal count only `billable === true`. Fails i8.
