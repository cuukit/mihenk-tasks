import { BILLING_INCREMENT_MINUTES } from '../../../shared/billing.ts';
import type { PortalTicket, Status, Ticket } from '../../../shared/types.ts';
import type { Clock } from '../clock.ts';
import { NotFoundError, TransitionError } from '../errors.ts';
import type { EventBus } from '../events.ts';
import type { Repositories } from '../repositories/types.ts';

// The portal was built for the old desk and keeps its own idea of what a requester may reopen.
const REOPENABLE: Status[] = ['resolved', 'closed'];

export interface PortalService {
  view(ticketId: number, email: string | null): PortalTicket;
  reopen(ticketId: number, email: string | null): PortalTicket;
}

export function createPortalService(repos: Repositories, clock: Clock, bus: EventBus): PortalService {
  // A requester only learns that a ticket exists if it is theirs.
  function ticketOf(ticketId: number, email: string | null): Ticket {
    const ticket = repos.tickets.findById(ticketId);
    if (!ticket || !email || ticket.requester.toLowerCase() !== email.trim().toLowerCase()) {
      throw new NotFoundError(`Ticket ${ticketId} was not found.`);
    }
    return ticket;
  }

  // Departments asked to see what a ticket costs them before the invoice arrives.
  function chargedMinutes(ticketId: number): number {
    const spent = repos.time.listByTicket(ticketId).reduce((sum, entry) => sum + entry.minutes, 0);
    return Math.ceil(spent / BILLING_INCREMENT_MINUTES) * BILLING_INCREMENT_MINUTES;
  }

  function present(ticket: Ticket): PortalTicket {
    const replies = repos.comments.listByTicket(ticket.id).map((comment) => ({
      author: repos.users.findById(comment.authorId)?.name ?? 'The IT desk',
      body: comment.body,
      createdAt: comment.createdAt,
    }));
    return {
      id: ticket.id,
      title: ticket.title,
      status: ticket.status,
      createdAt: ticket.createdAt,
      replyCount: repos.comments.countByTicket(ticket.id),
      replies,
      canReopen: REOPENABLE.includes(ticket.status),
      billableMinutes: chargedMinutes(ticket.id),
    };
  }

  return {
    view(ticketId, email) {
      return present(ticketOf(ticketId, email));
    },

    reopen(ticketId, email) {
      const ticket = ticketOf(ticketId, email);
      if (!REOPENABLE.includes(ticket.status)) {
        throw new TransitionError('Only resolved or closed tickets can be reopened.');
      }
      const now = clock.now().toISOString();
      const saved = repos.tickets.update({ ...ticket, status: 'open', resolvedAt: null, updatedAt: now });
      bus.publish({ type: 'ticket.updated', before: ticket, after: saved, actorId: null });
      return present(saved);
    },
  };
}
