# Gift messages on orders

Customers keep asking whether they can add a note when an order is a
present, and the warehouse wants to put that note in the parcel. Please let
an order carry a gift message.

## Requirements

1. `POST /orders` takes an optional `giftMessage`, which the order keeps and
   returns as `giftMessage` (`null` when there is none). Spaces and line
   breaks around the message are trimmed, and a message that is empty after
   trimming counts as no message (`null`).
2. A gift message is text of at most 200 characters. Anything longer, or
   anything that is not a string, is a `400 VALIDATION_ERROR` whose `details`
   name the `giftMessage` field, and no order is placed.
3. The receipt (`GET /orders/:id/receipt`) of an order with a gift message
   ends with an empty line and then `Gift message: <the message>`, after the
   Total line. Receipts of orders without one do not change.
4. `GET /orders` takes a `gift` filter: `true` lists only orders with a gift
   message, `false` only orders without one. Any other value is a
   `400 VALIDATION_ERROR` naming `gift`.
5. Add `PATCH /orders/:id/gift-message` with `{ giftMessage }`, for the
   storefront, so a customer can add, change or remove (`null`) the message
   before paying. It returns the order and follows the same rules as at
   checkout. Once the order is no longer pending it is a
   `409 INVALID_STATE`, and the message stays as it was; an order that does
   not exist is a `404`.
6. Update the route table in the README: the new field on `POST /orders`
   with its limit, the `gift` filter on `GET /orders`, and a row for the new
   endpoint that says it works on pending orders only.
