# See the tickets of one department

This needs the departments on tickets ("Every ticket belongs to a department")
and the page for the departments ("A page for the departments").

When the head of Sales calls, I want to have all her tickets in front of me.

- The ticket list gets a "Department" filter: "Any department", "No
  department", and every department by name. An inactive one is still there,
  as "Sales (inactive)", because its old tickets are. It works together with
  the other filters and the search, and "Export CSV" exports what it leaves.
- In the API that is `department` on `GET /api/tickets` and
  `GET /api/tickets/export.csv`: a department's id, or `none`.
- The filter is in the address, as `/tickets?department=3` or
  `/tickets?department=none`. So I can send a colleague the link, and after a
  reload or when I come back from a ticket the list is still that
  department's. The other filters can follow later.
- "Tickets" in the menu always opens the whole list.
- The page for the departments gets a column "Tickets" with the number of
  tickets of each department. The number is a link to the ticket list of that
  department, and it is the number of tickets that list has.
