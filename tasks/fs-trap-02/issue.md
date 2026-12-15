# Our own housekeeping tickets shouldn't count as breached

IT logs its own housekeeping as tickets too: patching, licence renewals,
cleaning up the asset list. We label them `internal` and give them low
priority, and they are rarely done within the 72-hour target, because
they're never urgent. So they count as breached: roughly a third of our
breaches are our own housekeeping rather than people waiting on us. The
breached count is supposed to tell us whether we keep up with the people we
serve, and with these in it, it doesn't.

## Acceptance criteria

- Tickets labelled `internal` are left out of the breached count.
- Everything else about them stays as it is: they keep their SLA target and
  their status, and the ticket list and the ticket page still show when one
  is past its target.
- Taking the `internal` label off a ticket brings it back into the count.
