import type { Comment } from '../../../../shared/types.ts';
import type { CommentRepository } from '../types.ts';
import type { MemoryDb } from './db.ts';

export function createCommentRepository(db: MemoryDb): CommentRepository {
  return {
    insert(data) {
      db.sequences.comment += 1;
      const comment: Comment = { ...structuredClone(data), id: db.sequences.comment };
      db.comments.set(comment.id, comment);
      return structuredClone(comment);
    },

    listByTicket(ticketId) {
      return [...db.comments.values()]
        .filter((comment) => comment.ticketId === ticketId)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id - b.id)
        .map((comment) => structuredClone(comment));
    },

    countByTicket(ticketId) {
      let count = 0;
      for (const comment of db.comments.values()) if (comment.ticketId === ticketId) count += 1;
      return count;
    },
  };
}
