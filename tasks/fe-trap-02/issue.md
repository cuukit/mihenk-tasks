# Apply the supplier's monthly price changes

Most of our range comes from one supplier, and our prices follow theirs. At
the start of every month their system emails us a price change file, one
product per line: our product code, a comma, and the change for that
product. Today nobody does anything with it until a customer notices that a
price is out of date, so the plan is to apply it in the back office as soon
as it arrives.

This month's file, as it came:

```
p-103, 10
p-102, -5
p-104, 2
p-107, 0
```

Please add an import for it to Manage products, next to "Import stock
count", working the same way in the page. There is no bulk price endpoint,
and we don't need one for a few dozen lines: save each changed product with
the existing product update (`updateProduct`), as the price field in the
table does.

## Acceptance criteria

- An "Import price changes" button on `/admin/products` opens a dialog with a
  text area where the file's lines are pasted, like the stock count import.
- Each line is `product code, change`; blank lines are skipped. The change
  is always a whole number, possibly negative (the supplier's file never has
  decimals), and `0` leaves the price as it is.
- A line that can't be read, or a code that is not one of our products,
  stops the whole import with a message that names the line, and no price
  changes.
- After the import the table shows the new prices, and a toast says how many
  products changed price.
- Products that are not in the file keep their price.
