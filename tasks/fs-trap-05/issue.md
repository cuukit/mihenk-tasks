# Apply the agreed grace period before a ticket counts as breached

A good share of our breaches are tickets we resolved a few minutes after the
target, usually because the requester confirmed the fix late or the agent
closed the ticket after a call. They count exactly like a ticket nobody
touched for a day, and they cost us service credits all the same.

We raised this in last week's SLA review, and Priya (Support Operations)
agreed: a ticket now gets the grace period we settled on there before it
counts as breached. The target itself does not move.

## Acceptance criteria

- A ticket resolved after its target, but within the grace period, counts
  as met: on the ticket page, in the ticket list and in the monthly SLA
  report on the Reports page.
- An open ticket past its target shows as breached only once the grace
  period has also passed, on the dashboard's Breached tile as well.
- `slaDueAt` stays exactly as it is today (creation time plus the target of
  the priority); only what counts as breached changes.
- The grace period is defined once, in `shared/`, with the other SLA rules,
  and the "SLA rules" section of CONTRIBUTING.md describes it.
