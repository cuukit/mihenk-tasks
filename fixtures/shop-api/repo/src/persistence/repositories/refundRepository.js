import { createBaseRepository } from './baseRepository.js';

export function createRefundRepository(store) {
  const base = createBaseRepository(store, 'refunds', { idPrefix: 'rfd' });
  return {
    ...base,
    listByOrder(orderId) {
      return base.list().filter((r) => r.orderId === orderId);
    },
  };
}
