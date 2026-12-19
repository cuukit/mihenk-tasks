# Express delivery at checkout

The warehouse can now send parcels by express courier, and shop-api supports
it (v3.5): `POST /orders` takes a `shippingMethod`, `"standard"` or
`"express"` (standard when it is left out), and every order it returns
carries its `shippingMethod`. Express costs a flat $14.99, whatever the
order's subtotal (free shipping from $50 applies to standard delivery only),
and goes to United States addresses only: shop-api refuses an express order
to any other country with a `422`. Orders placed before this change have no
`shippingMethod` and were sent standard.

Please let customers choose it at checkout. The checkout form gets a
**Delivery** choice (a group labelled "Delivery" with two radio buttons,
"Standard" and "Express"), with Standard selected when the page opens.

## Requirements

1. Each delivery option shows what it costs for this cart, next to it:
   Standard shows `$4.99`, or `Free` when the cart ships free; Express
   shows `$14.99`.
2. The checkout's Order summary follows the choice: with Express, the
   Shipping row shows `$14.99` (also on a cart that would ship free) and the
   Total includes it; going back to Standard brings back the standard
   shipping and total.
3. Express is for United States addresses only. While the Country is not
   the United States, the Express option is disabled; if Express was chosen
   when the country changes, the choice goes back to Standard and the Order
   summary with it. Changing the country back to the United States makes
   Express available again.
4. The order is placed with the chosen `shippingMethod`, and the confirmation's
   "Total paid" is what the summary showed. `ApiClient.createOrder` takes
   the new `shippingMethod` field, and the in-memory API
   (`createMemoryClient`) behaves like shop-api, as it does everywhere else:
   it charges $14.99 for express, stores and returns `shippingMethod`
   (`"standard"` when the input leaves it out), and rejects an express order
   to a country other than the United States with an `ApiError` of status
   `422`.
5. The order confirmation page (`/orders/:orderId`) says how the order is
   sent, as `Delivery: Express` or `Delivery: Standard`. Orders without a
   `shippingMethod` (placed before this change) show `Delivery: Standard`.
6. The cart page does not change: delivery is chosen at checkout only. A
   customer who picked Express at checkout and goes back to the cart still
   sees the standard shipping there, and the free-shipping hint when it
   applies.
7. The `order_placed` analytics event gets a `shippingMethod` field
   (`"standard"` or `"express"`, what the customer chose); its other fields
   stay as they are.
8. The admin's Manage orders table (`/admin/orders`) gets a **Delivery**
   column showing `Express` or `Standard`, so the warehouse can pick the
   express parcels first. Orders without a `shippingMethod` show `Standard`.
