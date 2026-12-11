# Daily sales report puts late-evening orders on the wrong day

From Marisol (customer support), forwarded by Finance:

> Finance's daily sales report for Thursday Nov 19 is short by three orders
> and Friday's has three too many. I looked them up: all three were placed
> between 11 and midnight on Thursday night, and their receipts say so
> ("Placed Nov 19, 2026, 11:12 PM" and so on). The order export for the 19th
> is missing the same three, so Finance's spreadsheet doesn't match the bank
> either. On Thursday night the dashboard's "today" tile also went back to
> zero around 11pm, which confused the evening shift.
>
> We think it started when the clocks went back on Nov 1. The weird part:
> staging, which we redeployed yesterday, puts the same kind of late order on
> the right day. Could the report be using UTC somewhere?

Expected: an order counts on the day the customer placed it, in the shop's
time, the same day its receipt shows. Whatever the cause, please make sure it
can't come back the next time the clocks change, in either direction.
