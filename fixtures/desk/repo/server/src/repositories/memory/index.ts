import type { Repositories } from '../types.ts';
import { createActivityRepository } from './activityRepository.ts';
import { createCommentRepository } from './commentRepository.ts';
import { createMemoryDb, type MemoryDb } from './db.ts';
import { createOutboxRepository } from './outboxRepository.ts';
import { createTicketRepository } from './ticketRepository.ts';
import { createTimeEntryRepository } from './timeEntryRepository.ts';
import { createUserRepository } from './userRepository.ts';

export function createMemoryRepositories(db: MemoryDb = createMemoryDb()): Repositories & { db: MemoryDb } {
  return {
    db,
    tickets: createTicketRepository(db),
    comments: createCommentRepository(db),
    users: createUserRepository(db),
    activity: createActivityRepository(db),
    time: createTimeEntryRepository(db),
    outbox: createOutboxRepository(db),
  };
}
