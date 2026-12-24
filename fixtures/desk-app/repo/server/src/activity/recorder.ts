import type { ActivityEvent, Ticket } from '../../../shared/types.ts';
import type { EventBus } from '../events.ts';
import type { Repositories } from '../repositories/types.ts';

type Change = Pick<ActivityEvent, 'kind' | 'from' | 'to'>;

function changes(before: Ticket, after: Ticket): Change[] {
  const result: Change[] = [];
  if (before.status !== after.status) result.push({ kind: 'status', from: before.status, to: after.status });
  if (before.priority !== after.priority) result.push({ kind: 'priority', from: before.priority, to: after.priority });
  if (before.assigneeId !== after.assigneeId) result.push({ kind: 'assignee', from: before.assigneeId, to: after.assigneeId });
  if (before.title !== after.title) result.push({ kind: 'title', from: before.title, to: after.title });
  if (before.labels.join(',') !== after.labels.join(',')) {
    result.push({ kind: 'labels', from: before.labels.join(', '), to: after.labels.join(', ') });
  }
  return result;
}

/** Writes a ticket's history from what the services publish. */
export function recordActivity(bus: EventBus, repos: Pick<Repositories, 'activity'>): void {
  bus.subscribe((event) => {
    switch (event.type) {
      case 'ticket.created':
        repos.activity.insert({
          ticketId: event.ticket.id,
          actorId: event.actorId,
          kind: 'created',
          from: null,
          to: null,
          at: event.ticket.createdAt,
        });
        return;
      case 'ticket.updated':
        for (const change of changes(event.before, event.after)) {
          repos.activity.insert({ ticketId: event.after.id, actorId: event.actorId, ...change, at: event.after.updatedAt });
        }
        return;
      case 'comment.added':
        repos.activity.insert({
          ticketId: event.ticket.id,
          actorId: event.comment.authorId,
          kind: 'comment',
          from: null,
          to: String(event.comment.id),
          at: event.comment.createdAt,
        });
        return;
      case 'time.logged':
        repos.activity.insert({
          ticketId: event.ticket.id,
          actorId: event.entry.userId,
          kind: 'time',
          from: null,
          to: String(event.entry.minutes),
          at: event.entry.createdAt,
        });
        return;
    }
  });
}
