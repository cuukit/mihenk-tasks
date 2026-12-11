import { EVENTS } from '../events/bus.js';
import { byNameThenId } from '../services/sorting.js';

const ALL = '*';

// Storefront listings are read far more often than the catalog changes, so
// the sorted active products are kept per category and rebuilt on the first
// read after a change. `version` moves on every change; the listing routes
// use it as their ETag.
export function createCatalogCache({ repos, events, enabled = true }) {
  const lists = new Map();
  let version = 1;

  function build(key) {
    let products = repos.products.list().filter((p) => p.active);
    if (key !== ALL) products = products.filter((p) => p.categoryId === key);
    return products.sort(byNameThenId);
  }

  function invalidate(categoryId) {
    lists.delete(ALL);
    lists.delete(categoryId);
    version += 1;
  }

  for (const type of [EVENTS.productCreated, EVENTS.productUpdated, EVENTS.productArchived]) {
    events.subscribe(type, ({ product }) => invalidate(product.categoryId));
  }

  return {
    // Active products sorted by name; one category's, or all of them.
    activeProducts(categoryId = ALL) {
      if (!enabled) return build(categoryId);
      if (!lists.has(categoryId)) lists.set(categoryId, build(categoryId));
      return [...lists.get(categoryId)];
    },

    version() {
      return version;
    },
  };
}
