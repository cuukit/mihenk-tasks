import { createBaseRepository } from './baseRepository.js';

export function createAuditRepository(store) {
  return createBaseRepository(store, 'audit', { idPrefix: 'aud' });
}
