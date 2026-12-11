# Saved items: move to cents and get rid of legacyFormat

From Marco (Payments):

The "Saved for later" feature was the last thing built before we standardised on cents, and it still keeps its prices in dollars — in memory and in what it writes to the customer's device. Every time someone touches it they have to remember to convert, and last sprint we shipped a price-drop badge that compared dollars with cents. Order history only uses the dollar helpers for its Total column, out of habit.

I'd like this finished properly:

- Saved items hold prices in cents in our code and in what is stored on the device, like the cart does.
- `src/utils/legacyFormat.ts` goes away; nothing should need it after this. Its tests can go with it, and the saved-items tests should describe the new shape.
- Nobody notices. Plenty of customers have saved lists on their devices from the current version, and those must come through exactly as they are today: same items, same prices to the cent, price-drop badges only where the price really dropped, and still right the next time they come back.

No visible change to any page.
