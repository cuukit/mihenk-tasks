import type { OutboxEmail } from '../../../../shared/types.ts';
import type { OutboxRepository } from '../types.ts';
import type { MemoryDb } from './db.ts';

export function createOutboxRepository(db: MemoryDb): OutboxRepository {
  return {
    insert(data) {
      db.sequences.email += 1;
      const email: OutboxEmail = { ...structuredClone(data), id: db.sequences.email };
      db.outbox.set(email.id, email);
      return structuredClone(email);
    },

    list(filter = {}) {
      return [...db.outbox.values()]
        .filter((email) => filter.ticketId === undefined || email.ticketId === filter.ticketId)
        .sort((a, b) => b.id - a.id)
        .map((email) => structuredClone(email));
    },
  };
}
