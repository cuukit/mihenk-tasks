# Tickets need more than one assignee

Bigger problems often need two or three of us at once (network plus accounts, say),
but a ticket can only be given to one person. The second person gets mentioned in a
comment, the ticket doesn't show up when they filter the list by their own name, and
things get dropped. Please let a ticket have several assignees — at most 3 different
people.

What I'd expect in the app:

- On the ticket list the column becomes `Assignees` and shows everyone on the ticket
  in the order they were added, joined with a comma and a space (`Grace Hopper, Alan
  Turing`), or `Unassigned`. The ticket page shows them the same way.
- In the new ticket and edit ticket forms, replace the Assignee dropdown with a set of
  checkboxes, one per person who can take tickets, in a group labelled `Assignees`.
  If more than 3 are ticked, saving shows `A ticket can have at most 3 assignees.` and
  saves nothing.
- The Assignee filter on the list shows a ticket to each of the people on it, and
  "Unassigned" means nobody is on it.
- Everything that counts per person counts a shared ticket for each of them: the
  workload report, the dashboard's unassigned count. The ticket history says who it
  was given to (`assigned the ticket to Grace Hopper, Alan Turing`), and the CSV
  export keeps its columns as they are, with everyone on the ticket in the Assignee
  column, joined the same way.
- People who have left still can't be given tickets.

For the API, tickets get `assigneeIds`: the user ids in the order they were added,
`[]` when nobody. `POST /api/tickets` and `PATCH /api/tickets/:id` take it; on a
PATCH, leaving it out keeps the assignees and `[]` removes them all. Someone listed
twice counts once and keeps their first place. More than 3 different people, an
unknown user, or anything that isn't a list of user ids is a `400 validation_failed`
with the message on `assigneeIds` (the limit message is the one above). The list
filter `assignee=<user id>` and `assignee=none` work as described for the app.

One thing to be careful about: the Facilities sync still only knows `assigneeId`. It
reads it every night and sends it back when something changed on their side. Keep
`assigneeId` on every ticket as the first assignee (`null` when nobody). When a
request sends `assigneeId` without `assigneeIds`, take it as one person: someone
already on the ticket changes nothing, anyone else becomes the only assignee, and
`null` removes everybody. Errors for such a request go on `assigneeId`, as they do
today.
