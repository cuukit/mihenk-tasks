import type { Comment } from '../../../shared/types.ts';
import { useUserName } from '../hooks/useUsers.tsx';
import { formatDateTime } from '../lib/format.ts';

function CommentItem({ comment }: { comment: Comment }) {
  const author = useUserName(comment.authorId);
  return (
    <li className="comment">
      <article aria-label={`Comment by ${author}`}>
        <header>
          <strong>{author}</strong> <time dateTime={comment.createdAt}>{formatDateTime(comment.createdAt)}</time>
        </header>
        <p>{comment.body}</p>
      </article>
    </li>
  );
}

export function CommentList({ comments }: { comments: Comment[] }) {
  if (comments.length === 0) return <p className="empty">No comments yet.</p>;
  return (
    <ol className="comments" aria-label="Comments">
      {comments.map((comment) => (
        <CommentItem key={comment.id} comment={comment} />
      ))}
    </ol>
  );
}
