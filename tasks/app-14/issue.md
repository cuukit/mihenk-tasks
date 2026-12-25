# The cart is still right after a while

People put something into the cart on Monday and come back on Friday. By then the mug costs more, the lamp is sold out and we've stopped selling the knife, and the cart shows none of it. They fill in the whole checkout, and then they get an error, or they pay another amount than the page said. I have one of those on the phone every week.

What I'd like:

- The cart and checkout go by what we have on Manage products at the moment somebody opens them, not by the day a thing was put in. The same when they come back to a window where one of them was still open. The product pages may be a few minutes behind, as they are today; the cart may not.
- When a price has changed, up or down, the item has today's price, the total goes by it, and the item says what it was when they put it in: "was $18.00".
- When we have fewer than they want, the quantity goes down to what we have, the total follows, and the item says "Only 2 left". When we have more than on the day they put it in, they can take more.
- When something is sold out, it stays in the cart and says "Out of stock". It doesn't count, not in the number of items and not in the total, and the rest can be ordered without it. Once we have it again, it counts again.
- A product we've hidden on Manage products isn't sold any more. It stays in the cart too, says "No longer available", doesn't count, and can only be taken out. Nobody can order it.
- When nothing in the cart can be bought, there is no "Go to checkout", and checkout has no "Place order".
- Checkout has no list of the items. It says the same things there, each with the name of the item, so that nobody has to go back to the cart to see why the total is another one.
- People pay the total that checkout shows them, never another one. If something has changed between opening checkout and "Place order", the order isn't placed. Checkout says what has changed and shows the new total, everything they typed is still there, and pressing "Place order" again places it.
- Many have the shop open in more than one window. What they do to the cart or to the saved list in one shows in the others straight away, with the numbers at the top, and nothing is lost when they put things in from both. After an order the cart is empty in all of them.
- "Saved for later" shows today's prices, and what's sold out or no longer sold, as of the moment they open it or come back to it. What they move from there into the cart comes at that price.
- The carts and saved lists people have on their devices today go on working, however old they are.
- When our server can't be reached, the cart stays as it is. It must not say that things are gone because somebody is on a train.

If the API has to learn something for this, Priya's team has agreed and builds it into shop-api the way we do it here, so please change the one the app carries together with the rest.
