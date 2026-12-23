import type { Comment, Ticket } from '../../../shared/types.ts';
import type { EventBus } from '../events.ts';
import type { Repositories } from '../repositories/types.ts';
import { subjectFor } from './subjects.ts';

/**
 * Tells requesters what happens to their tickets. Emails go to the outbox; the mailer
 * (not part of this repository) sends whatever is queued there.
 */
export function notifyRequesters(bus: EventBus, repos: Pick<Repositories, 'outbox' | 'comments' | 'users'>): void {
  function authorName(comment: Comment): string {
    return repos.users.findById(comment.authorId)?.name ?? 'The IT desk';
  }

  function queue(ticket: Ticket, kind: 'reply' | 'resolved', body: string): void {
    repos.outbox.insert({
      ticketId: ticket.id,
      to: ticket.requester,
      subject: subjectFor(kind, ticket),
      body,
      queuedAt: new Date().toISOString(),
    });
  }

  bus.subscribe((event) => {
    if (event.type === 'comment.added') {
      queue(event.ticket, 'reply', `${authorName(event.comment)} wrote:\n\n${event.comment.body}`);
      return;
    }
    if (event.type === 'ticket.updated' && event.after.status === 'resolved' && event.before.status !== 'resolved') {
      const comments = repos.comments.listByTicket(event.after.id);
      const latest = comments[comments.length - 1];
      let body = 'Your ticket has been resolved. If the problem is still there, reply to this email to reopen it.';
      if (latest) body += `\n\nLatest reply from ${authorName(latest)}:\n\n${latest.body}`;
      queue(event.after, 'resolved', body);
    }
  });
}
