# Take back part of an order

Most people who send something back keep the rest of the order, and some send it in two parcels. The shop knows nothing about any of it. I keep a spreadsheet, work out the refund by hand and correct the stock on Manage products, and the order goes on saying "Delivered" with the full total, to us and to the customer.

What I'd like:

- On Manage orders, a delivered order has a button "Take back items". It asks for each item of the order how many came back, in a field with the item's name, and "Record return" records it. When more comes back later, I do the same again. Orders we delivered before this change are no exception.
- An item can't come back more often than it was bought, all parcels taken together.
- Two of us work on that list, and one parcel must not be taken back twice. If my colleague records a return of an order while I'm filling in one for the same order, mine isn't recorded, and I'm told "This order has changed".
- The refund is what the customer paid for those items. If the order had a discount, that is less than the price: every item carries its share of it, by what it cost. Shipping is not refunded. While I fill in the numbers I see what it will be, "Refund: $25.00", and that is what's recorded.
- When everything has come back in the end, the refunds together are exactly what was paid for the goods, to the cent, however many parcels it took.
- What came back is in stock again.
- An order of which something has come back is "Partly returned", and "Returned" once everything has. That's its status wherever we show one, and the "Status" list on Manage orders gets the two at the end.
- "Items" and "Total", on Your orders and on Manage orders, are about what the customer has kept: when two towels of five came back, that is three items, and the total is lower by the refund.
- The order's own page still says what was paid in total. Below that it says what was refunded, "Refunded: $25.00", and next to an item how many of it came back, "2 returned".
- When an order is "Returned", nothing is left to send back. Your orders shows no day and no link under "Return by" then, like for a cancelled order, the order's page doesn't say until when items can be returned, and there is no "Take back items".
- In the CSV, `items`, `subtotal`, `discount`, `shipping` and `total` stay what was sold, because finance books returns by themselves. They get two more columns at the end for that, `items_returned` and `refunded`. `status` says `partly_returned` or `returned`, and `return_by` is empty for a returned order.

The API has to learn this too. Priya's team has agreed and builds it into shop-api the way we do it here, so please change the one the app carries together with the rest.
