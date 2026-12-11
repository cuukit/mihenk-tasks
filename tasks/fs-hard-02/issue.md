# Closed should mean closed

From Priya in Support Operations:

> We keep finding tickets that were closed months ago and then reopened, by an agent
> or by the requester from the portal, for something that only looks like the old
> problem. It wrecks the history and the monthly report, because the old ticket
> suddenly has new work on it. From now on a closed ticket stays closed. Resolved is
> different: that's "we think it's fixed", and the requester or we can still reopen it
> as today.

So: nobody can reopen a closed ticket any more, not from the desk and not through
the portal. Trying should be refused the same way as any other move the workflow
doesn't allow.

If the problem really is back, the agent opens a follow-up instead. On a closed
ticket's page, put a `Create follow-up` button where the status buttons are. It opens
a new ticket and takes you to it. The new ticket:

- is titled `Follow-up to #13: <the old title>` (13 being the closed ticket's number),
- has the same requester, priority and labels, and the same description,
- starts open and unassigned, with its own SLA from the moment it was created,
- shows a link `Follow-up to #13` on its page that goes to the old ticket.

The old ticket isn't touched. In the API that's `POST /api/tickets/:id/follow-up`,
answering `201` with the new ticket; tickets get a `followUpOf` field with the number
of the ticket they follow up on, `null` for everything else. Asking for a follow-up
to a ticket that isn't closed is refused like a move the workflow doesn't allow.
