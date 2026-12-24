# Merge duplicate tickets

When the VPN is down we get the same ticket five times. We close four of them
by hand and copy the comments over, the time that was logged stays behind on
the wrong ticket, and two weeks later somebody reopens one of the four.

- On the page of a ticket that isn't needed there is a field "Merge into
  ticket" for the number of the ticket to keep (with or without the `#`) and a
  button "Merge". After that I'm on the page of the ticket that is kept.
- The comments and the time move to the kept ticket. Each stays as it is: who
  wrote it, when, for which day. The comments are in the order they were
  written. Nothing else of the kept ticket changes.
- The duplicate is closed. Its page says "Merged into #12" with a link to that
  ticket, and nothing can be done with it any more: no change, no comment, no
  time, no reopening, not on the portal either. The API answers
  `invalid_transition` (409).
- A merged ticket is out of the way: it isn't in the ticket list, the export
  or the numbers on the dashboard. Its own address still works.
- The requester of the duplicate gets one email, "Merged: [#7] VPN is down",
  that names the ticket we go on with as `#12`. The moved comments are not
  emailed again to anyone.
- The history of the duplicate says "merged the ticket into #12", that of the
  kept one "merged #7 into this ticket".
- A ticket can't be merged into itself, into one that doesn't exist, or into
  one that was itself merged. The message is at the field.

In the API it is `POST /api/tickets/7/merge` with `{ "into": 12 }`; it answers
with the ticket that is kept. A ticket has `mergedInto`, the number of the
ticket it was merged into, or `null`.
