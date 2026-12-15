# A low-stock list for the back office

The warehouse finds out a product has run out when the storefront starts
refusing orders for it. They'd like a list they can check every morning of
what is about to run out, so they can reorder in time.

## Requirements

1. Add `GET /products/low-stock`. It returns
   `{ threshold, items: [{ productId, sku, name, available }] }`: every product
   whose available stock (`onHand - reserved`, as in `GET /products/:id/stock`)
   is at or below the threshold. The products with the fewest available units
   come first; products with the same number are ordered by name.
2. It takes an optional `threshold` query parameter that replaces the
   default; `threshold` in the response is the one that was applied.
3. `threshold` must be a whole number, 0 or more. Anything else (empty,
   negative, a fraction, text) is a `400 VALIDATION_ERROR` whose `details`
   name the `threshold` field.
4. Inactive products are never listed, however little stock they have.
5. The list is for the back office only: the storefront's key gets `403`.
6. The default threshold is 5, and it can be changed per environment with a
   `SHOP_LOW_STOCK_THRESHOLD` variable, read with the rest of the
   configuration in `src/config.js`.
7. Document the endpoint in the endpoint table of `docs/api.md`, with its
   `threshold` parameter and who may call it (admin), and the new variable,
   with its default, in the configuration table of the README.
