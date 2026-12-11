# Sort the admin products table by its column headers

The catalogue team restocks from `/admin/products` every Monday. With 200+ products they scroll up and down hunting for what is low on stock or priced wrong, and they've asked for what every spreadsheet does: click a column header to sort by it.

They want this on **Name**, **Price**, **Stock** and **Updated** (Category, Status and Actions stay plain headers, no button). First click sorts ascending, the next click on the same header flips it, and clicking another column starts that one ascending. Names should sort the way a person expects (not case-sensitive), prices and stock by their numbers ($9.00 before $10.00 before $100.00), and Updated by date, oldest first when ascending. Until someone clicks, rows stay in the order the API sends them.

Two things from Sam on the design-system side, since the team uses screen readers and the keyboard a lot: the headers need to be proper buttons whose accessible name is just the column name (if you add an arrow, hide it from screen readers), and the column headers should carry `aria-sort` — "ascending" or "descending" on the sorted one and "none" on the other sortable ones, including before anything is sorted.

Also: they often sort by Price and then fix a price inline. The row should move to where it now belongs after saving.
