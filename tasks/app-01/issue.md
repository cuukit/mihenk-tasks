# Keep the product list the way I narrowed it

When I look for something in the shop I pick a category, type a few letters, sort by price, and the moment I open a product and come back the list is the whole catalogue again. I also can't send anyone "our kitchen things, cheapest first": the address says `/products` whatever I do. It's the same in the back office. I pick "Shipped" on Manage orders, reload the page, and I'm looking at every order again.

What I'd like:

- The address follows the list: the search text, the category and the sort order on Products, the status on Manage orders. If I copy the address into another window, or reload, I get the same list, and the search box and the drop-downs show what it is narrowed by. That goes for whatever I typed, `100%` and `hat & glove` included.
- After I open a product, the browser's Back button and the "← Back to products" link both bring me to the list as I left it.
- Back from the list itself goes to the page I was on before the list. It shouldn't walk back through every letter I typed or every drop-down I tried.
- An old or mistyped address, say with a category we don't have, shows the list without that filter, not an empty page or an error.
- When nothing is narrowed, the addresses stay plain `/products` and `/admin/orders`.
