import { createBaseRepository } from './baseRepository.js';

export function createCategoryRepository(store) {
  const base = createBaseRepository(store, 'categories', { idPrefix: 'cat' });
  return {
    ...base,
    findBySlug(slug) {
      return base.list().find((c) => c.slug === slug);
    },
  };
}
