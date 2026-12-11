import type { TimeEntry } from '../../../../shared/types.ts';
import type { TimeEntryRepository } from '../types.ts';
import type { MemoryDb } from './db.ts';

export function createTimeEntryRepository(db: MemoryDb): TimeEntryRepository {
  return {
    insert(data) {
      db.sequences.timeEntry += 1;
      const entry: TimeEntry = { ...structuredClone(data), id: db.sequences.timeEntry };
      db.timeEntries.set(entry.id, entry);
      return structuredClone(entry);
    },

    findById(id) {
      const entry = db.timeEntries.get(id);
      return entry ? structuredClone(entry) : undefined;
    },

    listByTicket(ticketId) {
      return [...db.timeEntries.values()]
        .filter((entry) => entry.ticketId === ticketId)
        .sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id)
        .map((entry) => structuredClone(entry));
    },

    remove(id) {
      db.timeEntries.delete(id);
    },
  };
}
