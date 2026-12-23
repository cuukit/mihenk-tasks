import type { ApiClient } from './client';

export interface CatalogCacheOptions {
  /** How long a catalogue read is reused, in milliseconds. */
  ttlMs?: number;
  /** Milliseconds since the epoch; tests pass a fixed clock. */
  now?: () => number;
}

interface Entry {
  storedAt: number;
  value: Promise<unknown>;
}

export const CATALOG_TTL_MS = 5 * 60_000;

/**
 * Reuses catalogue reads (categories, the storefront listing, single products)
 * for a few minutes. Shoppers go back and forth between the list and product
 * pages a lot, and shop-api's listing is the slowest call we make.
 *
 * Only reads are cached. Orders, promotions and reviews always go to the API.
 */
export function withCatalogCache(client: ApiClient, options: CatalogCacheOptions = {}): ApiClient {
  const ttlMs = options.ttlMs ?? CATALOG_TTL_MS;
  const now = options.now ?? (() => Date.now());
  const entries = new Map<string, Entry>();

  function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
    const entry = entries.get(key);
    if (entry && now() - entry.storedAt < ttlMs) return entry.value as Promise<T>;
    const value = load();
    entries.set(key, { storedAt: now(), value });
    // A failed read must not stick: the next visit tries again.
    value.catch(() => {
      if (entries.get(key)?.value === value) entries.delete(key);
    });
    return value;
  }

  return {
    ...client,
    listCategories: () => cached('categories', () => client.listCategories()),
    listProducts: () => cached('products', () => client.listProducts()),
    getProduct: (id) => cached(`product:${id}`, () => client.getProduct(id)),
    async updateProduct(id, patch) {
      const updated = await client.updateProduct(id, patch);
      entries.set(`product:${id}`, { storedAt: now(), value: Promise.resolve(updated) });
      return updated;
    },
  };
}
