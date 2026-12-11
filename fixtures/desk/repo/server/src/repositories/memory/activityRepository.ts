import type { ActivityEvent } from '../../../../shared/types.ts';
import type { ActivityRepository } from '../types.ts';
import type { MemoryDb } from './db.ts';

export function createActivityRepository(db: MemoryDb): ActivityRepository {
  return {
    insert(data) {
      db.sequences.activity += 1;
      const event: ActivityEvent = { ...structuredClone(data), id: db.sequences.activity };
      db.activity.set(event.id, event);
      return structuredClone(event);
    },

    listByTicket(ticketId) {
      return [...db.activity.values()]
        .filter((event) => event.ticketId === ticketId)
        .sort((a, b) => a.at.localeCompare(b.at) || a.id - b.id)
        .map((event) => structuredClone(event));
    },
  };
}
