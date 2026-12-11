# Add a "Best selling" sort to the product list

Merchandising wants the shop to lead with what actually sells. "Featured" is hand-curated and goes stale within a week; nobody has updated the ranks since September. Let's add a sort by sales and make it what people see first.

## Acceptance criteria

- The "Sort by" menu on `/products` has a new option **"Best selling"**.
- "Best selling" orders products by the number of units sold in the last 30 days, highest first. Products with equal sales are ordered by name, A to Z.
- "Best selling" is the default sort when someone opens `/products`. "Featured" stays in the menu as an option.
- Out-of-stock products are still listed in their place; they just can't be added to the cart (as today).
