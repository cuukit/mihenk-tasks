# Put requesters' email replies on their tickets

Every email the desk sends invites the requester to answer it, and the
"resolved" email even says "reply to this email to reopen it". People do,
but their replies never reach the desk: they pile up in the shared mailbox,
and once a week someone copies the important ones onto tickets by hand.
Usually too late.

The mail team says their mailer, the one that sends what is in our outbox,
receives those replies too. It already passes replies on to HR's and
Legal's case systems, the same way for everyone, and they'll switch the desk
on as soon as we can take them. Please get the desk ready for it.

## Acceptance criteria

- A requester's reply to one of our emails is added to its ticket as a
  comment, shown with the requester's email address as the author.
- The ticket is found from the `[#12]` in the subject. A reply from an
  address that is not the ticket's requester is not added.
- A reply to a resolved or closed ticket also reopens it, as the email
  promises (the same move as reopening from the portal).
- Agents see these comments on the ticket page like any other comment, and
  no email goes back to the requester about their own reply.
