import type { ActivityEvent, Comment, OutboxEmail, Ticket, TimeEntry, User } from '../../../../shared/types.ts';

/** The in-memory tables behind the repositories. One per app instance. */
export interface MemoryDb {
  tickets: Map<number, Ticket>;
  comments: Map<number, Comment>;
  users: Map<string, User>;
  activity: Map<number, ActivityEvent>;
  timeEntries: Map<number, TimeEntry>;
  outbox: Map<number, OutboxEmail>;
  sequences: { ticket: number; comment: number; activity: number; timeEntry: number; email: number };
}

export function createMemoryDb(): MemoryDb {
  return {
    tickets: new Map(),
    comments: new Map(),
    users: new Map(),
    activity: new Map(),
    timeEntries: new Map(),
    outbox: new Map(),
    sequences: { ticket: 0, comment: 0, activity: 0, timeEntry: 0, email: 0 },
  };
}
