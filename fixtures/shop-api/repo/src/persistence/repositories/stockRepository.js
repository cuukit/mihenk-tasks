import { createBaseRepository } from './baseRepository.js';

// One stock record per product: { productId, onHand, reserved }.
export function createStockRepository(store) {
  const base = createBaseRepository(store, 'stock', { keyField: 'productId' });
  return {
    ...base,
    getOrEmpty(productId) {
      return base.get(productId) ?? { productId, onHand: 0, reserved: 0 };
    },
  };
}
