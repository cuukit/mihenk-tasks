import type { ActivityEvent } from '../../../shared/types.ts';
import { useUsers } from '../hooks/useUsers.tsx';
import { actorName, describeActivity } from '../lib/activity.ts';
import { formatAgo, formatDateTime } from '../lib/format.ts';

export function ActivityList({ events }: { events: ActivityEvent[] }) {
  const { byId } = useUsers();
  if (events.length === 0) return <p className="empty">No history yet.</p>;
  const now = new Date();
  return (
    <ol className="activity" aria-label="History">
      {events.map((event) => (
        <li key={event.id}>
          <strong>{actorName(event, byId)}</strong> {describeActivity(event, byId)}{' '}
          <time dateTime={event.at} title={formatDateTime(event.at)}>
            {formatAgo(event.at, now)}
          </time>
        </li>
      ))}
    </ol>
  );
}
