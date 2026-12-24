# Download the month's billing for Excel

On the first of every month I retype the Billing table of the Reports page into Excel, for the invoices. I'd like a "Download for Excel" link or button in the Billing part of that page.

- It gives me a CSV file of the month I'm looking at, named after it: `billing-2026-03.csv`. After I choose another month, it's the file of that one. The name and what is in the file always belong to the same month, also when the page is slow.
- The columns are "Ticket", "Title", "Requester" and "Billable hours": the ticket's number and what the table shows, in the same order. The last line says "Total" in the first column and has the total hours in the last. The commas and quotes work as in the CSV export of the Tickets page.
- Double-clicking it has to be enough. Names like "Müller" or "Zoë" come out garbled in Excel when a file doesn't begin with the mark that says it is UTF-8 (the byte order mark), so please put that in.
- Titles come from whoever reports the problem, whatever they type. One that begins with `=`, `+`, `-` or `@` was run as a formula last month. Put an apostrophe in front of those, as I do by hand.
- When nothing was logged in a month there is nothing to download, so it isn't offered.
