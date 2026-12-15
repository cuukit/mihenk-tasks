# Stop suggesting sold-out products under a product

The "You might also like" row under a product keeps sending people to
things they can't buy. It's on every product page, right under the product,
and even someone who opens the shop for the first time gets it, so it's the
first thing a lot of new customers click. On a busy week half of what it
shows is sold out, and they click through only to find an "Out of stock"
badge. That's a lost sale twice over.

## Acceptance criteria

- "You might also like" on the product page no longer shows products that
  are out of stock.
- It fills the freed places with products that are in stock, so it shows as
  many products as it does today when there are enough to show.
- When there is nothing in stock to suggest, the row is not shown at all,
  rather than an empty heading.
- Nothing else on the product page changes.
