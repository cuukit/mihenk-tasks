import { useState } from 'react';
import { TRANSITIONS } from '../../../shared/status.ts';
import type { Status, Ticket } from '../../../shared/types.ts';
import { useApi } from '../api/ApiContext.tsx';
import { ActivityList } from '../components/ActivityList.tsx';
import { CommentForm } from '../components/CommentForm.tsx';
import { CommentList } from '../components/CommentList.tsx';
import { ErrorMessage } from '../components/ErrorMessage.tsx';
import { LabelList } from '../components/LabelList.tsx';
import { Loading } from '../components/Loading.tsx';
import { PriorityBadge } from '../components/PriorityBadge.tsx';
import { SlaIndicator } from '../components/SlaIndicator.tsx';
import { StatusBadge } from '../components/StatusBadge.tsx';
import { TimeLog } from '../components/TimeLog.tsx';
import { useAsync } from '../hooks/useAsync.ts';
import { useUserName } from '../hooks/useUsers.tsx';
import { formatDateTime } from '../lib/format.ts';
import { Link } from '../router.tsx';

const ACTION_LABELS: Record<Status, string> = {
  open: 'Reopen',
  in_progress: 'Start progress',
  resolved: 'Resolve',
  closed: 'Close',
};

function TicketDetails({ ticket, onChange }: { ticket: Ticket; onChange(ticket: Ticket): void }) {
  const api = useApi();
  const assignee = useUserName(ticket.assigneeId);
  const [failure, setFailure] = useState<unknown>();

  async function move(status: Status) {
    setFailure(undefined);
    try {
      onChange(await api.updateTicket(ticket.id, { status }));
    } catch (error) {
      setFailure(error);
    }
  }

  return (
    <>
      <div className="page-header">
        <h1>{ticket.title}</h1>
        <Link to={`/tickets/${ticket.id}/edit`} className="button">
          Edit
        </Link>
      </div>

      <dl className="ticket-meta">
        <dt>Status</dt>
        <dd>
          <StatusBadge status={ticket.status} />
        </dd>
        <dt>Priority</dt>
        <dd>
          <PriorityBadge priority={ticket.priority} />
        </dd>
        <dt>Assignee</dt>
        <dd>{assignee}</dd>
        <dt>Requester</dt>
        <dd>
          {ticket.requester} (<Link to={`/tickets/${ticket.id}/requester-view`}>what they see</Link>)
        </dd>
        <dt>SLA</dt>
        <dd>
          <SlaIndicator ticket={ticket} />
        </dd>
        <dt>Opened</dt>
        <dd>{formatDateTime(ticket.createdAt)}</dd>
        <dt>Labels</dt>
        <dd>{ticket.labels.length > 0 ? <LabelList labels={ticket.labels} /> : 'None'}</dd>
      </dl>

      <div className="status-actions" role="group" aria-label="Change status">
        {TRANSITIONS[ticket.status].map((status) => (
          <button key={status} type="button" onClick={() => move(status)}>
            {ACTION_LABELS[status]}
          </button>
        ))}
      </div>
      {failure !== undefined && <ErrorMessage error={failure} />}

      <div className="description">
        {ticket.description.split('\n').map((line, index) => (
          <p key={index}>{line}</p>
        ))}
      </div>
    </>
  );
}

export function TicketDetailPage({ id }: { id: number }) {
  const api = useApi();
  const loaded = useAsync(() => api.getTicket(id), `ticket-${id}`);
  const comments = useAsync(() => api.listComments(id), `comments-${id}`);
  const time = useAsync(() => api.getTime(id), `time-${id}`);
  const activity = useAsync(() => api.listActivity(id), `activity-${id}`);
  const [updated, setUpdated] = useState<Ticket>();
  const ticket = updated?.id === id ? updated : loaded.data;

  function changed(next: Ticket) {
    setUpdated(next);
    activity.reload();
  }

  return (
    <article className="ticket-detail">
      <Link to="/tickets">Back to tickets</Link>
      {loaded.status === 'error' && <ErrorMessage error={loaded.error} />}
      {!ticket && loaded.status === 'loading' && <Loading label="Loading ticket…" />}
      {ticket && <TicketDetails ticket={ticket} onChange={changed} />}

      {ticket && (
        <section aria-labelledby="comments-heading">
          <h2 id="comments-heading">Comments</h2>
          {comments.status === 'error' && <ErrorMessage error={comments.error} />}
          {comments.data && <CommentList comments={comments.data} />}
          <CommentForm
            ticketId={id}
            onPosted={() => {
              comments.reload();
              activity.reload();
            }}
          />
        </section>
      )}

      {ticket && (
        <section aria-labelledby="time-heading">
          <h2 id="time-heading">Time</h2>
          {time.status === 'error' && <ErrorMessage error={time.error} />}
          {time.data && (
            <TimeLog
              ticketId={id}
              time={time.data}
              onChange={() => {
                time.reload();
                activity.reload();
              }}
            />
          )}
        </section>
      )}

      {ticket && (
        <section aria-labelledby="history-heading">
          <h2 id="history-heading">History</h2>
          {activity.status === 'error' && <ErrorMessage error={activity.error} />}
          {activity.data && <ActivityList events={activity.data} />}
        </section>
      )}
    </article>
  );
}
