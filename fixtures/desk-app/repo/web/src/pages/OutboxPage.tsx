import { useApi } from '../api/ApiContext.tsx';
import { ErrorMessage } from '../components/ErrorMessage.tsx';
import { Loading } from '../components/Loading.tsx';
import { useAsync } from '../hooks/useAsync.ts';
import { formatDateTime } from '../lib/format.ts';
import { Link } from '../router.tsx';

export function OutboxPage() {
  const api = useApi();
  const emails = useAsync(() => api.listOutbox(), 'outbox');

  return (
    <section>
      <h1>Outbox</h1>
      <p>Emails to requesters, newest first. Nothing is sent from this environment; the mailer sends what is listed here.</p>
      {emails.status === 'error' && <ErrorMessage error={emails.error} />}
      {emails.data === undefined && emails.status === 'loading' && <Loading label="Loading emails…" />}
      {emails.data && emails.data.length === 0 && <p className="empty">No emails yet.</p>}
      {emails.data && emails.data.length > 0 && (
        <ol className="outbox" aria-label="Emails">
          {emails.data.map((email) => (
            <li key={email.id}>
              <article aria-label={email.subject}>
                <header>
                  <strong>{email.subject}</strong> to {email.to}, {formatDateTime(email.queuedAt)}{' '}
                  <Link to={`/tickets/${email.ticketId}`}>Ticket #{email.ticketId}</Link>
                </header>
                <pre>{email.body}</pre>
              </article>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
