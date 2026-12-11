# Change the status of several tickets at once

After an outage we usually have a dozen tickets about the same thing, and once it's
fixed someone has to open each one and press Resolve. Let us pick several tickets on
the list and move them to a status in one go.

On the list: a checkbox on every row (labelled `Select <ticket title>`, e.g.
`Select Printer jam`). Once something is ticked, show how many (`2 selected`), a
`New status` select with the usual status names and an `Apply` button; with nothing
ticked, none of that should be there. Apply sends the whole selection in one request,
then says what happened in a status message — `Updated 3 tickets.`, or `Updated 1
ticket.` — with ` 2 could not be updated.` added when some didn't make it (so
`Updated 3 tickets. 2 could not be updated.`). The list then reloads with the new
statuses and the boxes are cleared.

Some of the selected tickets may not be allowed to make the move (a closed ticket can
only be reopened, for example). Leave those alone and report them; they must not stop
the others. Apart from that it should be exactly as if someone had changed each ticket
on its own — same workflow, same timestamps, same history, same email to the
requester. A ticket that already has the status counts as done.

The ops team wants to script this, so it needs to be in the API:
`POST /api/tickets/bulk-status` with `{ "ids": [1, 2, 3], "status": "resolved" }`,
answering `200` with `{ "updated": [...], "failed": [...] }`. `updated` lists the ids
that now have the status, in the order sent (an id sent twice only once); `failed` has
one `{ "id", "code", "message" }` per ticket left alone, in the order sent, with code
`not_found` or `invalid_transition`. A request with no ids, more than 50, anything
that isn't a ticket id, or an unknown status changes nothing and gets the usual
validation error, on `ids` or `status`.
