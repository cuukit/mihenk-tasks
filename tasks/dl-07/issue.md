# Put a ticket on hold until a day

Half of my list is tickets I can't do anything about until next Tuesday: a
part is on order, someone is on holiday. I scroll past them ten times a day.

- On the page of a ticket that isn't resolved or closed I can choose a day in
  "Hold until" and press "Put on hold". It then says "On hold until 14 Mar
  2026", and there is a button "Take off hold".
- As long as it is on hold it isn't in the ticket list, the export or the
  numbers on the dashboard.
- The "Status" filter of the list gets "On hold" at the end. It shows the
  tickets that are on hold, and only those; the other filters and the export
  work with it. In the API that is `GET /api/tickets?status=on_hold`.
- On the chosen day it is back in the list by itself, from midnight UTC on.
  Nobody has to do anything.
- The day has to be after today, otherwise it is refused with a message at the
  field.
- Resolving or closing a ticket ends its hold. Whatever else happens to it
  doesn't, and holding it changes neither its status nor its SLA target.
- The history says "put the ticket on hold until 14 Mar 2026" and "took the
  ticket off hold".

In the API a ticket has `holdUntil`, a day like `2026-03-14`, or `null` when it
isn't on hold. It is changed with `PATCH /api/tickets/:id`.
