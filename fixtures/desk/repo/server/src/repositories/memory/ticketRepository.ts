import { UNASSIGNED, type SortKey } from '../../../../shared/query.ts';
import type { Ticket, TicketSummary } from '../../../../shared/types.ts';
import type { TicketFilter, TicketRepository } from '../types.ts';
import type { MemoryDb } from './db.ts';

type Comparator = (a: Ticket, b: Ticket) => number;

const byId: Comparator = (a, b) => a.id - b.id;

const COMPARATORS: Record<SortKey, Comparator> = {
  newest: (a, b) => b.createdAt.localeCompare(a.createdAt) || -byId(a, b),
  oldest: (a, b) => a.createdAt.localeCompare(b.createdAt) || byId(a, b),
  updated: (a, b) => b.updatedAt.localeCompare(a.updatedAt) || -byId(a, b),
  sla: (a, b) => a.slaDueAt.localeCompare(b.slaDueAt) || byId(a, b),
};

function matches(ticket: Ticket, filter: TicketFilter): boolean {
  if (filter.status && ticket.status !== filter.status) return false;
  if (filter.priority && ticket.priority !== filter.priority) return false;
  if (filter.assignee) {
    if (filter.assignee === UNASSIGNED) {
      if (ticket.assigneeId !== null) return false;
    } else if (ticket.assigneeId !== filter.assignee) {
      return false;
    }
  }
  if (filter.label && !ticket.labels.includes(filter.label)) return false;
  if (filter.q) {
    const needle = filter.q.toLowerCase();
    const haystack = `${ticket.title}\n${ticket.description}`.toLowerCase();
    if (!haystack.includes(needle)) return false;
  }
  return true;
}

function toSummary(ticket: Ticket): TicketSummary {
  const { description: _description, ...summary } = ticket;
  return structuredClone(summary);
}

export function createTicketRepository(db: MemoryDb): TicketRepository {
  return {
    insert(data) {
      db.sequences.ticket += 1;
      const ticket: Ticket = { ...structuredClone(data), id: db.sequences.ticket };
      db.tickets.set(ticket.id, ticket);
      return structuredClone(ticket);
    },

    update(ticket) {
      if (!db.tickets.has(ticket.id)) throw new Error(`Ticket ${ticket.id} does not exist`);
      db.tickets.set(ticket.id, structuredClone(ticket));
      return structuredClone(ticket);
    },

    findById(id) {
      const ticket = db.tickets.get(id);
      return ticket ? structuredClone(ticket) : undefined;
    },

    search(filter, sort) {
      return [...db.tickets.values()]
        .filter((ticket) => matches(ticket, filter))
        .sort(COMPARATORS[sort])
        .map(toSummary);
    },

    labelsInUse() {
      const labels = new Set<string>();
      for (const ticket of db.tickets.values()) {
        for (const label of ticket.labels) labels.add(label);
      }
      return [...labels].sort();
    },
  };
}
