import type { TicketTime, TimeEntry } from '../../../shared/types.ts';
import { validateTimeEntryInput } from '../../../shared/validation.ts';
import type { Clock } from '../clock.ts';
import { ForbiddenError, NotFoundError, UnauthenticatedError, ValidationError } from '../errors.ts';
import type { EventBus } from '../events.ts';
import type { Repositories } from '../repositories/types.ts';

export interface TimeService {
  list(ticketId: number): TicketTime;
  log(ticketId: number, raw: unknown, userId: string | null): TimeEntry;
  remove(ticketId: number, entryId: number, userId: string | null): void;
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function createTimeService(repos: Repositories, clock: Clock, bus: EventBus): TimeService {
  function requireTicket(ticketId: number) {
    const ticket = repos.tickets.findById(ticketId);
    if (!ticket) throw new NotFoundError(`Ticket ${ticketId} was not found.`);
    return ticket;
  }

  function requireUser(userId: string | null): string {
    if (!userId || !repos.users.findById(userId)) throw new UnauthenticatedError();
    return userId;
  }

  return {
    list(ticketId) {
      requireTicket(ticketId);
      const entries = repos.time.listByTicket(ticketId);
      return { entries, totalMinutes: entries.reduce((sum, entry) => sum + entry.minutes, 0) };
    },

    log(ticketId, raw, userId) {
      const author = requireUser(userId);
      const ticket = requireTicket(ticketId);
      const result = validateTimeEntryInput(raw);
      if (!result.ok) throw new ValidationError(result.errors);
      const entry = repos.time.insert({
        ticketId,
        userId: author,
        minutes: result.value.minutes,
        date: result.value.date ?? today(),
        note: result.value.note ?? '',
        createdAt: clock.now().toISOString(),
      });
      bus.publish({ type: 'time.logged', ticket, entry });
      return entry;
    },

    remove(ticketId, entryId, userId) {
      const author = requireUser(userId);
      requireTicket(ticketId);
      const entry = repos.time.findById(entryId);
      if (!entry || entry.ticketId !== ticketId) throw new NotFoundError(`Time entry ${entryId} was not found.`);
      if (entry.userId !== author) throw new ForbiddenError('You can only remove your own time entries.');
      repos.time.remove(entryId);
    },
  };
}
