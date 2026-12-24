import type { TicketSummary } from '../../../shared/types.ts';
import { useUserName } from '../hooks/useUsers.tsx';
import { formatDateTime } from '../lib/format.ts';
import { Link } from '../router.tsx';
import { LabelList } from './LabelList.tsx';
import { PriorityBadge } from './PriorityBadge.tsx';
import { SlaIndicator } from './SlaIndicator.tsx';
import { StatusBadge } from './StatusBadge.tsx';

export function TicketRow({ ticket }: { ticket: TicketSummary }) {
  const assignee = useUserName(ticket.assigneeId);
  return (
    <tr>
      <td className="ticket-title">
        <Link to={`/tickets/${ticket.id}`}>{ticket.title}</Link>
        <LabelList labels={ticket.labels} />
      </td>
      <td>
        <StatusBadge status={ticket.status} />
      </td>
      <td>
        <PriorityBadge priority={ticket.priority} />
      </td>
      <td>{assignee}</td>
      <td>
        <SlaIndicator ticket={ticket} />
      </td>
      <td>{formatDateTime(ticket.updatedAt)}</td>
    </tr>
  );
}
