import { PRIORITY_LABELS } from '../../../shared/priority.ts';
import { STATUS_LABELS } from '../../../shared/status.ts';
import type { ActivityEvent, Priority, Status, User } from '../../../shared/types.ts';
import { formatDuration } from './format.ts';

type Names = Map<string, User>;

function name(id: string | null, users: Names): string {
  if (id === null) return 'nobody';
  return users.get(id)?.name ?? id;
}

/** The sentence after the actor's name: "changed the status from Open to Resolved". */
export function describeActivity(event: ActivityEvent, users: Names): string {
  switch (event.kind) {
    case 'created':
      return 'created the ticket';
    case 'status':
      return `changed the status from ${STATUS_LABELS[event.from as Status]} to ${STATUS_LABELS[event.to as Status]}`;
    case 'priority':
      return `changed the priority from ${PRIORITY_LABELS[event.from as Priority]} to ${PRIORITY_LABELS[event.to as Priority]}`;
    case 'assignee':
      return event.to === null ? 'unassigned the ticket' : `assigned the ticket to ${name(event.to, users)}`;
    case 'title':
      return `renamed the ticket to "${event.to}"`;
    case 'labels':
      return event.to ? `changed the labels to ${event.to}` : 'removed the labels';
    case 'comment':
      return 'commented';
    case 'time':
      return `logged ${formatDuration(Number(event.to) * 60_000)}`;
  }
}

/** Who did it, as the history shows it. Changes without an agent came from the requester portal. */
export function actorName(event: ActivityEvent, users: Names): string {
  return event.actorId === null ? 'The requester' : name(event.actorId, users);
}
