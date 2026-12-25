# Discount codes

The January newsletter and the cards we put into the parcels will carry discount codes. An order has long had room for a discount, and finance's export has a column for it, but there is nowhere in the shop to type a code. These are the ones we begin with; new ones I'll send you as they come.

| Code | Takes off | Goods for at least | First day | Last day |
| --- | --- | --- | --- | --- |
| WELCOME10 | 10% | | | |
| THANKS5 | $5.00 | $30.00 | | |
| GIFT20 | $20.00 | | | |
| AUTUMN10 | $10.00 | $60.00 | October 1, 2026 | November 30, 2026 |
| SPRING15 | 15% | | March 1, 2027 | March 31, 2027 |

- The order summary, in the cart and at checkout, has a field "Discount code" with a button "Apply". Enter in the field does the same as the button. People type codes in small letters and with a space behind them, and that's fine.
- With a code applied, the summary has a line with the code and what it takes off, the total is lower by that much, and a button "Remove code" takes it off again. The code stays with the cart, also after a reload, until the order is placed. The next cart starts without one.
- There is one code per order. Applying another one replaces it. Trying one that we don't have, or that isn't in its days, changes nothing about the one that's there.
- The discount is on the goods. It never takes anything off the shipping, and never more than the goods cost. Free shipping still goes by what the goods cost before the discount.
- A percentage is worked out on all the goods together and rounded to the nearest cent, half a cent up.
- The discount follows the cart. While there are too few goods for a code, it stays with the cart and takes nothing off, and the summary says "THANKS5 needs goods for $30.00 or more". As soon as there are enough, it counts. Nobody has to wait for that: the order can be placed at the total that is shown.
- A code counts from the beginning of its first day to the end of its last, in the store's time zone. Before and after, the page says "SPRING15 starts on Mar 1, 2027" or "AUTUMN10 ended on Nov 30, 2026", and for one we don't have, "There is no code SUMMER".
- What the page says is what people pay. When a code ends while somebody is filling in the form, "Place order" doesn't place the order at another price. Checkout says that the code has ended and shows the total without it, and pressing "Place order" again places it.
- The page of an order shows the code and the discount, and with each item what was really paid for it, like "Paid $22.50". The discount is shared out by what the items cost, and those amounts add up to the goods minus the discount, to the cent. I go by them when something comes back.
- "Manage orders" gets a column "Discount" with the code and the amount. The CSV keeps its columns and gets one more at the end, `discount_code`.

The API has to learn this too. Priya's team has agreed and builds it into shop-api the way we do it here, so please change the one the app carries together with the rest.
