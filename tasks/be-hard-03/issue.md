# Product URLs should follow renames

From Jo (Marketing):

We rename products more than we expected: "Hario Kettle" became "Fellow Stagg
Kettle" when we switched suppliers, and its page is still
`/products/hario-kettle`. Google shows the old name in the URL, the
marketplace lists it under the old name, and it looks sloppy in our emails.

From now on, when a product is renamed, its storefront URL should follow the
new name, like it would for a new product with that name (so "Fellow Stagg
Kettle" → `fellow-stagg-kettle`, with the usual `-2` if that's taken).

But: every link we ever sent out has to keep working. The old URL must still
open the same product (the storefront looks products up by slug, and will
redirect to the current URL when the product it gets back has a different
slug). An old URL must never end up showing a different product, even if we
later create a new product with the old name.

Changing only the price or the description must not touch the URL, and
neither should a rename that comes out to the same URL anyway (fixing
capitals, say).
