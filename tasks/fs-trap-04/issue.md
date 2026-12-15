# Close billed months for time entries, and let people catch up on last week

Two requests about logging time, one from Finance and one from the team
leads, collected here because they touch the same form.

**Finance (Marta):** We invoice every department from the billing report on
the 1st of the month, for the month before. People still log time on days of
a month we have already invoiced, and then the report for that month no
longer matches the invoices we sent. Once a month has been invoiced it
should be closed: no more time entries dated in it.

**Team leads:** Several people log their time once a week, on Monday
morning, for the week before. That is fine with us as long as it happens
within a week. Please make sure everyone can always log time for any of the
last seven days, but nothing older, and never for a day in the future.

## Acceptance criteria

- `POST /api/tickets/:id/time` refuses an entry dated in the future or more
  than seven days before today, with a message under the date.
- An entry dated today or on any of the seven days before is always
  accepted.
- An entry dated in a month that has already been invoiced is refused, with
  a message under the date.
- The time form on the ticket page shows these messages the way it shows
  the other errors.
