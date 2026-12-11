import { byNameThenId } from './sorting.js';

// Read-only views of the catalog for the storefront's navigation and the
// marketplace feed. Both read the cached listings.
export function createCatalogService({ repos, catalog, clock }) {
  return {
    summary() {
      const categories = repos.categories
        .list()
        .sort(byNameThenId)
        .map((c) => ({ id: c.id, name: c.name, slug: c.slug, productCount: catalog.activeProducts(c.id).length }));
      return { categories, productCount: catalog.activeProducts().length };
    },

    // The marketplace pulls this every hour. `url` is the storefront path.
    feed() {
      const slugs = new Map(repos.categories.list().map((c) => [c.id, c.slug]));
      const items = catalog.activeProducts().map((p) => {
        const stock = repos.stock.getOrEmpty(p.id);
        return {
          id: p.id,
          sku: p.sku,
          name: p.name,
          url: `/products/${p.slug}`,
          category: slugs.get(p.categoryId) ?? null,
          priceCents: p.priceCents,
          inStock: stock.onHand - stock.reserved > 0,
        };
      });
      return { generatedAt: clock.now().toISOString(), items };
    },
  };
}
