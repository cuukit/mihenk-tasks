import type { ParsedTicketQuery } from '../../../shared/query.ts';
import { computeSlaDueAt } from '../../../shared/sla.ts';
import { STATUS_LABELS, canTransition, isDone } from '../../../shared/status.ts';
import type { Page, Ticket, TicketSummary } from '../../../shared/types.ts';
import { MESSAGES, validateTicketInput, validateTicketPatch } from '../../../shared/validation.ts';
import type { Clock } from '../clock.ts';
import { NotFoundError, TransitionError, ValidationError } from '../errors.ts';
import type { EventBus } from '../events.ts';
import { paginate } from '../http/paginate.ts';
import type { Repositories } from '../repositories/types.ts';
import { normalizeLabels } from './labels.ts';

export interface TicketService {
  list(query: ParsedTicketQuery): Page<TicketSummary>;
  get(id: number): Ticket;
  create(raw: unknown, actorId?: string | null): Ticket;
  update(id: number, raw: unknown, actorId?: string | null): Ticket;
}

export function createTicketService(repos: Repositories, clock: Clock, bus: EventBus): TicketService {
  function requireTicket(id: number): Ticket {
    const ticket = repos.tickets.findById(id);
    if (!ticket) throw new NotFoundError(`Ticket ${id} was not found.`);
    return ticket;
  }

  function checkAssignee(assigneeId: string | null | undefined): void {
    if (!assigneeId) return;
    const user = repos.users.findById(assigneeId);
    if (!user) throw new ValidationError({ assigneeId: MESSAGES.assigneeUnknown });
    if (!user.active) throw new ValidationError({ assigneeId: MESSAGES.assigneeInactive });
  }

  /** Only known users are recorded as the actor; anything else is anonymous. */
  function actor(actorId: string | null | undefined): string | null {
    return actorId && repos.users.findById(actorId) ? actorId : null;
  }

  return {
    list(query) {
      const { page, pageSize, sort, ...filter } = query;
      return paginate(repos.tickets.search(filter, sort), page, pageSize);
    },

    get(id) {
      return requireTicket(id);
    },

    create(raw, actorId = null) {
      const result = validateTicketInput(raw);
      if (!result.ok) throw new ValidationError(result.errors);
      const input = result.value;
      checkAssignee(input.assigneeId);

      const now = clock.now().toISOString();
      const ticket = repos.tickets.insert({
        title: input.title,
        description: input.description,
        requester: input.requester,
        priority: input.priority,
        assigneeId: input.assigneeId ?? null,
        labels: normalizeLabels(input.labels ?? []),
        status: 'open',
        createdAt: now,
        updatedAt: now,
        slaDueAt: computeSlaDueAt(now, input.priority),
        resolvedAt: null,
      });
      bus.publish({ type: 'ticket.created', ticket, actorId: actor(actorId) });
      return ticket;
    },

    update(id, raw, actorId = null) {
      const result = validateTicketPatch(raw);
      if (!result.ok) throw new ValidationError(result.errors);
      const patch = result.value;
      const ticket = requireTicket(id);
      checkAssignee(patch.assigneeId);

      const now = clock.now().toISOString();
      const next: Ticket = { ...ticket, updatedAt: now };
      if (patch.title !== undefined) next.title = patch.title;
      if (patch.description !== undefined) next.description = patch.description;
      if (patch.requester !== undefined) next.requester = patch.requester;
      // The SLA target stays as it was set at creation (CONTRIBUTING.md, "SLA rules").
      if (patch.priority !== undefined) next.priority = patch.priority;
      if (patch.assigneeId !== undefined) next.assigneeId = patch.assigneeId;
      if (patch.labels !== undefined) next.labels = normalizeLabels(patch.labels);

      if (patch.status !== undefined && patch.status !== ticket.status) {
        if (!canTransition(ticket.status, patch.status)) {
          throw new TransitionError(
            `A ticket that is ${STATUS_LABELS[ticket.status].toLowerCase()} cannot be moved to ${STATUS_LABELS[patch.status].toLowerCase()}.`,
          );
        }
        next.status = patch.status;
        if (isDone(patch.status) && !isDone(ticket.status)) next.resolvedAt = now;
        if (!isDone(patch.status)) next.resolvedAt = null;
      }

      const saved = repos.tickets.update(next);
      bus.publish({ type: 'ticket.updated', before: ticket, after: saved, actorId: actor(actorId) });
      return saved;
    },
  };
}
