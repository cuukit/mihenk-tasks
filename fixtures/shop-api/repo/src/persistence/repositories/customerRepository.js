import { createBaseRepository } from './baseRepository.js';

export function createCustomerRepository(store) {
  const base = createBaseRepository(store, 'customers', { idPrefix: 'cus' });
  return {
    ...base,
    findByEmail(email) {
      return base.list().find((c) => c.email === email);
    },
  };
}
