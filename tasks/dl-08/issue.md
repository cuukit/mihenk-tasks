# A monthly budget for a department

This needs the page for the departments ("A page for the departments") and the
billing by department ("Billing by department").

Some departments have agreed a number of hours a month with us. Nobody notices
when it is used up until the invoice is there.

- A department can have a monthly budget: whole hours, 1 to 1000, or none. In
  the API that is `monthlyHours`, a number or `null`.
- On the page for the departments the form for adding one and the one for
  editing it get a field "Monthly budget (hours)" that may stay empty, and the
  table a column "Monthly budget" with "10 h", or "None".
- In the reports, "Billable hours by department" gets a column "Budget" with
  the hours written like the other hours (`10.00`), or "None". When a
  department has used more than its budget in that month, the line also says
  by how much: "Over by 1.25 hours". Using exactly the budget is not over.
- The report's rows in the API get `budgetMinutes`, a number or `null`. It is
  `null` for "No department".
- There is one budget, for every month: changing it changes what the report
  says about earlier months too. That's fine.
