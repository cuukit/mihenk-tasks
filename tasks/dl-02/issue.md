# Every ticket belongs to a department

This needs the departments from "The desk should know the departments it works
for".

For the invoice we have to know which department a ticket is for. Nearly
always the requester's address says it: people in Sales write from
`@sales.acme.example`. When it doesn't, the agent knows.

- A ticket has a `departmentId`, or `null` when it belongs to none. It comes
  back wherever the API returns tickets, the list included.
- A new ticket gets the department whose domain is the part after the `@` of
  the requester's address (capitals don't matter), if there is an active one.
  When whoever creates the ticket says which department it is, also that it is
  none (`null`), that counts instead.
- The form for a new ticket has a "Department" field with "By the requester's
  address" chosen at first, then "No department" and the active departments
  by name.
- In "Edit ticket" the field shows the ticket's department, and it can be
  changed to another one or to "No department". Changing the requester later
  doesn't change the department.
- A ticket can't be given a department that doesn't exist or is inactive; the
  field says so. But a ticket that already has one keeps it when the
  department becomes inactive: the ticket still shows it, and saving other
  changes in "Edit ticket" leaves it as it is.
- The ticket's page shows "Department" with its name, or "None".
- The history says "moved the ticket to Sales" when it changes, or "took the
  ticket out of its department".
