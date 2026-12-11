# Apply a promo code in the cart

Marketing starts sending percentage-off codes in the newsletter next month (the first one is WELCOME10). shop-api already knows the codes: `ApiClient.getPromotion(code)` resolves to the promotion or `null`, and `createOrder` accepts an optional `promoCode` and applies the discount again on the server. What's missing is the UI.

On the cart page, under the Order summary, we want a **"Promo code"** field with an **"Apply"** button (Enter in the field should work too). People will paste codes from the newsletter in all sorts of ways, so " welcome10 " has to work; we always show the code the way the API spells it.

Once a code is accepted, the Order summary gets a line **"Discount (WELCOME10)"** between Subtotal and Shipping with the discount as a negative amount (e.g. -$5.00), and the Total comes down accordingly. The discount is the promotion's percentage of the merchandise subtotal, rounded to the cent, exactly as shop-api computes it — which also means free shipping is still earned on the subtotal before the discount. The field is replaced by "WELCOME10 applied" and a **"Remove code"** button that takes it off again.

If the code isn't valid, show **"This code is not valid."** under the field, the way the checkout form shows its errors, and change nothing else.

The code carries over to checkout: same Discount line and Total there, and the order goes to the API with the code so "Total paid" on the confirmation matches. After an order is placed, the next cart starts without a code.
