import type { Comment, Ticket, TimeEntry } from '../../shared/types.ts';

/** What happened to a ticket. Services publish these; the history, the outbox and the dashboard listen. */
export type DeskEvent =
  | { type: 'ticket.created'; ticket: Ticket; actorId: string | null }
  | { type: 'ticket.updated'; before: Ticket; after: Ticket; actorId: string | null }
  | { type: 'comment.added'; ticket: Ticket; comment: Comment }
  | { type: 'time.logged'; ticket: Ticket; entry: TimeEntry };

export type Listener = (event: DeskEvent) => void;

export interface EventBus {
  publish(event: DeskEvent): void;
  subscribe(listener: Listener): () => void;
}

/**
 * Listeners run synchronously, in the order they subscribed, before the request answers;
 * a listener that throws fails the request, so they must not.
 */
export function createEventBus(): EventBus {
  const listeners: Listener[] = [];
  return {
    publish(event) {
      for (const listener of [...listeners]) listener(event);
    },
    subscribe(listener) {
      listeners.push(listener);
      return () => {
        const index = listeners.indexOf(listener);
        if (index >= 0) listeners.splice(index, 1);
      };
    },
  };
}
