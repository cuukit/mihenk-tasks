import type { Comment } from '../../../shared/types.ts';
import { validateCommentInput } from '../../../shared/validation.ts';
import type { Clock } from '../clock.ts';
import { NotFoundError, UnauthenticatedError, ValidationError } from '../errors.ts';
import type { EventBus } from '../events.ts';
import type { Repositories } from '../repositories/types.ts';

export interface CommentService {
  list(ticketId: number): Comment[];
  add(ticketId: number, raw: unknown, userId: string | null): Comment;
}

export function createCommentService(repos: Repositories, clock: Clock, bus: EventBus): CommentService {
  function requireTicket(ticketId: number) {
    const ticket = repos.tickets.findById(ticketId);
    if (!ticket) throw new NotFoundError(`Ticket ${ticketId} was not found.`);
    return ticket;
  }

  return {
    list(ticketId) {
      requireTicket(ticketId);
      return repos.comments.listByTicket(ticketId);
    },

    add(ticketId, raw, userId) {
      if (!userId || !repos.users.findById(userId)) throw new UnauthenticatedError();
      const ticket = requireTicket(ticketId);
      const result = validateCommentInput(raw);
      if (!result.ok) throw new ValidationError(result.errors);
      const comment = repos.comments.insert({
        ticketId,
        authorId: userId,
        body: result.value.body,
        createdAt: clock.now().toISOString(),
      });
      bus.publish({ type: 'comment.added', ticket, comment });
      return comment;
    },
  };
}
