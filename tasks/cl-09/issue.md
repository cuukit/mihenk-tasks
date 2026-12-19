# Let agents log time that is not billed

From Marta in Finance:

> Every month I go through the billing report by hand and strike out time
> that should never reach a department: the team's own training, re-doing
> work after one of our own mistakes, the time Omar spent on the printer
> driver we broke in January. Then the portal still shows the struck-out
> time to the requester as "billed so far", and I get emails asking why the
> invoice is lower than the portal said. Agents know at the moment they log
> it whether time is billable. Please let them say so, and keep it out of
> everything that bills.

The billing rules in CONTRIBUTING ("Billing") stay as they are; they now
apply to the billable entries only.

## Requirements

1. A time entry has a `billable` flag, `true` or `false`.
   `POST /api/tickets/:id/time` takes it in the body; an entry logged
   without it is billable. The entry the POST answers and the entries of
   `GET /api/tickets/:id/time` carry it. Anything other than `true` or
   `false` is refused like the other fields (`validation_failed`), with the
   message `Billable must be true or false.` for `billable`.
2. The billing report (`GET /api/reports/billing`) bills only billable
   entries. Finance's rule is unchanged: each billable entry is rounded up
   to the quarter hour on its own, then they are added up, and
   `totalBillableMinutes` is the sum of the rows.
3. A ticket whose time in the month is all non-billable has no row in the
   billing report: Finance does not want lines of 0.00 hours on an invoice.
4. What the portal tells the requester they are billed so far
   (`billableMinutes` of `GET /api/portal/tickets/:id`) leaves non-billable
   entries out, like the report.
5. On the ticket page, the Log time form gets a `Billable` checkbox, ticked
   by default. Logging with it unticked logs a non-billable entry. After an
   entry is logged the box is ticked again, so the next entry is billable
   unless someone unticks it.
6. On the ticket page, a non-billable entry says `Not billable` in the list
   of time entries, and the `Billable:` figure under the list leaves
   non-billable entries out. `Total:` still counts every entry.
7. People sometimes pick the wrong setting. Add
   `PATCH /api/tickets/:id/time/:entryId` with `{ "billable": false }` (or
   `true`), answering the updated entry. The same rules as for removing an
   entry apply: only the person who logged it may change it (anyone else
   gets `403 forbidden`), and an entry that is not on that ticket is `404`.
8. Time logged before this change was all billed and stays billable: the
   entries that already exist, the demo data included, come back with
   `billable: true`, and the billing report keeps billing them.
9. Document it in the README: the new `PATCH` route in the route table, and
   the `billable` field in the `POST /api/tickets/:id/time` row or in the
   "Time and billing" section.
