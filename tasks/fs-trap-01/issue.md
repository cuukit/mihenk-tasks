# Changing a ticket's priority should update its SLA target

When we escalate a ticket from low to urgent, the list and the ticket page still count
down from the old target (three days for a low ticket), so an escalated ticket looks
relaxed when it isn't. The other way round is just as confusing: a ticket that was
logged as urgent by mistake and lowered to normal keeps showing as "Breached", and
it shows up in my breach list even though nobody did anything wrong.

The SLA target should follow the priority the ticket has now.

## Acceptance criteria

- When a ticket's priority changes (`PATCH /api/tickets/:id` or the edit form),
  `slaDueAt` is recalculated with the target of the new priority.
- The ticket list and the ticket page show the new target right after the change.
- A ticket whose priority is lowered gets the longer target: one that was breached as
  urgent but is within the normal target no longer shows as "Breached".
- Tickets whose priority doesn't change keep their current `slaDueAt`.
