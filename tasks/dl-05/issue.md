# Billing by department

This needs the departments on tickets ("Every ticket belongs to a
department").

What Finance needs on the first of the month is one line per department, not
one per ticket.

- The Billing part of the Reports page gets a second table, "Billable hours by
  department", with "Department", "Cost centre" and "Billable hours", for the
  chosen month. It has the departments that time was logged for in that month,
  by name, the inactive ones too. Time on tickets without a department is in a
  last line "No department", with an empty cost centre.
- The hours add up to the total below, to the minute: they follow the same
  rule as the rest of the billing.
- When nothing was logged, there is no such table.
- The numbers come from `GET /api/reports/departments?month=2026-03`:

  ```json
  {
    "month": "2026-03",
    "rows": [
      { "departmentId": 1, "name": "Sales", "costCentre": "CC-4100", "billableMinutes": 75 },
      { "departmentId": null, "name": "No department", "costCentre": "", "billableMinutes": 15 }
    ],
    "totalBillableMinutes": 90
  }
  ```

  Like the other reports it takes this month when none is given.
  `GET /api/reports/billing` stays as it is, Finance's own sheet reads it.
