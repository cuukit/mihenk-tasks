# Confidential tickets

There are things HR and Legal don't write to us about any more: an account that has to be closed before the person has been told, a laptop that somebody has to search. Everybody on the desk can read every ticket. So they phone, and then nothing is written down. We have promised them that a ticket can be confidential from now on: only the people who deal with it can read it, the rest of us just see that it is there.

- "New ticket" and "Edit ticket" get a checkbox "Confidential", off at first.
- In the ticket list a confidential ticket stays at its place for everybody, with its status, priority, assignee and SLA. Whoever may not read it sees "Confidential" where the title is, no labels, and doesn't find it by searching for words in it. The CSV export does the same and leaves out the requester.
- Whoever may not read it and opens it anyway sees "This ticket is confidential." and nothing else, on the ticket's page as on the pages for editing it and for what the requester sees. The API answers `forbidden`.
- For those who may read it nothing else changes. "Confidential" stands next to the title.
- The dashboard and the reports count it like any other ticket. In the billing report its title is "Confidential", for everybody.
- The requester notices nothing: the emails and the portal are the same as for other tickets. On our Outbox page those emails are only listed for people who may read the ticket.
- Facilities doesn't need these tickets. Its nightly sync gets `forbidden` for them.
- The history says "made the ticket confidential" and "made the ticket readable for everybody".
