import { STATUS_LABELS } from '../../../shared/status.ts';
import { useApi } from '../api/ApiContext.tsx';
import { ErrorMessage } from '../components/ErrorMessage.tsx';
import { Loading } from '../components/Loading.tsx';
import { useAsync } from '../hooks/useAsync.ts';
import { formatDateTime, formatDuration, plural } from '../lib/format.ts';
import { Link } from '../router.tsx';

/** The ticket as the requester sees it on the portal, so agents can check what went out. */
export function RequesterViewPage({ id }: { id: number }) {
  const api = useApi();
  const view = useAsync(async () => {
    const ticket = await api.getTicket(id);
    return { requester: ticket.requester, portal: await api.getPortalTicket(id, ticket.requester) };
  }, `requester-view-${id}`);

  return (
    <article className="requester-view">
      <Link to={`/tickets/${id}`}>Back to the ticket</Link>
      {view.status === 'error' && <ErrorMessage error={view.error} />}
      {view.status === 'loading' && <Loading label="Loading what the requester sees…" />}
      {view.data && (
        <>
          <h1>What {view.data.requester} sees</h1>
          <section className="portal-preview" aria-label="Portal page">
            <h2>{view.data.portal.title}</h2>
            <p>
              Status: {STATUS_LABELS[view.data.portal.status]} · Opened {formatDateTime(view.data.portal.createdAt)} ·{' '}
              {plural(view.data.portal.replyCount, 'reply', 'replies')}
            </p>
            <p>Billable time so far: {formatDuration(view.data.portal.billableMinutes * 60_000)}</p>
            {view.data.portal.replies.length > 0 && (
              <ol className="comments" aria-label="Replies">
                {view.data.portal.replies.map((reply, index) => (
                  <li key={index} className="comment">
                    <strong>{reply.author}</strong> <time dateTime={reply.createdAt}>{formatDateTime(reply.createdAt)}</time>
                    <p>{reply.body}</p>
                  </li>
                ))}
              </ol>
            )}
            {view.data.portal.canReopen && <p>The requester can reopen this ticket from the portal.</p>}
          </section>
        </>
      )}
    </article>
  );
}
