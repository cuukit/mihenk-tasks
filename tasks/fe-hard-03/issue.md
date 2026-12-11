# Max 10 of any product per order

From Priya in operations:

Resellers cleared out the Cast Iron Skillet twice last month — one order took 12, another 15 — and regular customers had to wait three weeks for the next batch. From Monday, no single order can contain more than 10 of the same product. shop-api will start refusing bigger orders that day, but we don't want customers to find out at checkout.

So the shop itself should simply not let anyone put more than 10 of a product in their cart, the same quiet way it already stops at what's in stock. Some people have carts sitting on their devices with more than 10 of something already; those should come down to 10 too, so they can still check out.

No new wording needed for now; we'll add a note on the product pages once legal has looked at it.
