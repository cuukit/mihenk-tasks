# Region switch for German number and date formats

A good share of our traffic now comes from Germany (we ship there in US dollars). Customers there read "$1,234.56" and "Mar 5, 2026" awkwardly, and a couple have mistaken the thousands separator for a decimal point. Before we translate anything, we want a region switch that only changes how numbers and dates are written. Currency stays US dollars and amounts don't change.

Please put a **"Region"** select in the site header, on every page, with **"United States"** (en-US, the default) and **"Deutschland"** (de-DE). With Deutschland chosen, prices and dates everywhere a shopper or an admin sees them follow de-DE conventions: `$1,234.56` becomes `1.234,56 $`, `Mar 5, 2026` becomes `05.03.2026`, and a date with a time like `Mar 5, 2026, 2:30 PM` becomes `05.03.2026, 14:30`. Dates stay in the store's time zone (UTC). "Everywhere" really means everywhere — product list and pages, reviews, saved items, cart, checkout, the confirmation, the orders page, the policy pages and the admin. Switching should apply to what's already on screen, no reload.

The choice should stick on that device: closing and reopening the shop keeps the region. And since screen readers and browsers pick the language from it, `<html lang="…">` should always match the current region (`en-US` or `de-DE`), including on first load.

Not part of this: translating text, how the admin's price fields parse what is typed (they keep accepting `12.99`), and the finance CSV export, which finance reads with a script and must stay exactly as it is.
