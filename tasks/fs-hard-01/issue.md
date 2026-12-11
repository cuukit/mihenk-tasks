# Tickets of people who left lose their assignee

Since we deactivated Katherine Johnson on the Team page, two things have gone wrong
with the tickets she still had.

First, Dana from Facilities IT says their nightly sync fails on every one of them. It
reads the ticket and writes it back with their changes, and our API answers with "This
person is no longer active and cannot be given tickets." Nobody is giving her
anything; the ticket was already hers.

Second, on our side those tickets quietly become unassigned as soon as anyone edits
them. Omar fixed a typo in a title yesterday and the ticket dropped out of everyone's
view, because it no longer had an assignee.

A ticket that someone who left still has should keep that person until somebody
deliberately moves it. In the edit form she should show as the current assignee, as
`Katherine Johnson (left)` like in the list filter, and saving the form without
touching the assignee keeps her — also if someone picks another name in the form and
then changes their mind before saving. The rule from IT Operations still stands: nobody can
be *given* a ticket once they're deactivated, so she must not be offered for other
tickets or new ones, and once a ticket has been moved to someone else it can't be
moved back to her.
