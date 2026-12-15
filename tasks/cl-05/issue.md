# Make Manage orders workable for the warehouse team

The warehouse team lives on Manage orders (`/admin/orders`) now, and with a
few hundred orders a week it has become hard to use. They asked for the
changes below, all on that page.

## Requirements

1. A search field labelled "Search orders" narrows the list to orders whose
   number contains what is typed, or whose customer name contains it,
   ignoring case. It combines with the status filter, and "Export CSV"
   exports what is listed.
2. The status filter is kept in the address as `?status=<status>` (for
   example `/admin/orders?status=shipped`), so a filtered view can be
   bookmarked and shared: opening such an address selects that status,
   choosing a status updates the address, and "All statuses" removes the
   parameter. An unknown status in the address shows all orders.
3. Above the table, a line says how many orders are listed after the
   filters: `4 orders`, `1 order`, `0 orders`.
4. Placed orders get a "Cancel" button in the Actions column (labelled
   `Cancel #<number>` for screen readers). It opens a dialog titled
   `Cancel order #<number>?` with two buttons: "Keep order" closes it, and
   "Cancel order" cancels the order through the API, shows it as Cancelled
   and confirms with the toast `Order #<number> is cancelled`. Other orders
   get no Cancel button.
5. A placed order that was placed more than 48 hours ago shows a "Late"
   badge in its Status cell. Orders in any other status never do. Use the
   app's clock (`useClock`), as the rest of the app does.
6. Customers outside the United States show their country code after their
   name in the Customer column: `Grace Hopper (GB)`. US customers show their
   name alone.
