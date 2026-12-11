import { createBaseRepository } from './baseRepository.js';

export function createProductRepository(store) {
  const base = createBaseRepository(store, 'products', { idPrefix: 'prd' });
  return {
    ...base,
    findBySku(sku) {
      return base.list().find((p) => p.sku === sku);
    },
    findBySlug(slug) {
      return base.list().find((p) => p.slug === slug);
    },
  };
}
