# One money formatter, and a currency setting for the Canadian shop

From Sam (Platform):

The Canadian shop goes live next month on its own deployment of this API,
selling in Canadian dollars. Today "USD" is baked into how we print money, and
we print money in three places that each do it their own way: the receipt,
the first back office's order summary (`/v1/orders/:id/summary`) and the
accountant's CSV export. I'd like this cleaned up before we add a second
currency on top:

- one formatter for money, used by all three, instead of three copies;
- a `currency` setting (default `USD`; `SHOP_CURRENCY` in the environment,
  like the other settings) that the receipt and the back-office summary
  show instead of `USD`.

This is a cleanup, so for a USD shop nothing may change, character for
character: the old back office parses the summary's strings, and the
accountant's spreadsheet reads the CSV's plain numbers (the CSV has no
currency in it and doesn't get one). For the CAD shop the only difference
should be the currency code.
