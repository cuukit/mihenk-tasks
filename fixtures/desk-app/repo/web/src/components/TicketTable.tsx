import type { TicketSummary } from '../../../shared/types.ts';
import { TicketRow } from './TicketRow.tsx';

export function TicketTable({ tickets }: { tickets: TicketSummary[] }) {
  return (
    <table className="tickets" aria-label="Tickets">
      <thead>
        <tr>
          <th scope="col">Title</th>
          <th scope="col">Status</th>
          <th scope="col">Priority</th>
          <th scope="col">Assignee</th>
          <th scope="col">SLA</th>
          <th scope="col">Updated</th>
        </tr>
      </thead>
      <tbody>
        {tickets.map((ticket) => (
          <TicketRow key={ticket.id} ticket={ticket} />
        ))}
      </tbody>
    </table>
  );
}
