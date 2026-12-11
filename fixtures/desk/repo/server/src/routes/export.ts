import { PRIORITY_LABELS } from '../../../shared/priority.ts';
import { parseTicketQuery, type SortKey } from '../../../shared/query.ts';
import { formatHours, BILLING_INCREMENT_MINUTES } from '../../../shared/billing.ts';
import { SLA_STATE_LABELS, slaState } from '../../../shared/sla.ts';
import { STATUS_LABELS } from '../../../shared/status.ts';
import type { TicketSummary } from '../../../shared/types.ts';
import { ValidationError } from '../errors.ts';
import type { Router } from '../http/router.ts';
import { toCsv } from '../lib/csv.ts';
import type { Repositories } from '../repositories/types.ts';

// en-CA writes days as YYYY-MM-DD, which keeps exports sorted by name.
const FILE_DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'UTC' });

type Row = TicketSummary;

// The export was written before the list could be sorted on the server; it still orders its own rows.
const EXPORT_ORDER: Record<SortKey, (a: Row, b: Row) => number> = {
  newest: (a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id,
  oldest: (a, b) => a.createdAt.localeCompare(b.createdAt) || a.id - b.id,
  updated: (a, b) => b.updatedAt.localeCompare(a.updatedAt) || b.id - a.id,
  sla: (a, b) => a.slaDueAt.localeCompare(b.slaDueAt) || a.id - b.id,
};

const HEADER = [
  'ID',
  'Title',
  'Status',
  'Priority',
  'Assignee',
  'Requester',
  'Labels',
  'Created',
  'SLA due',
  'SLA',
  'Time spent (min)',
  'Billable hours',
];

/** Every ticket that matches the list's filters, in the list's order, without paging. */
export function registerExportRoutes(router: Router, repos: Repositories): void {
  router.get('/api/tickets/export.csv', ({ query }) => {
    const parsed = parseTicketQuery(query);
    if (!parsed.ok) throw new ValidationError(parsed.errors);
    const { page: _page, pageSize: _pageSize, sort, ...filter } = parsed.value;
    const tickets = repos.tickets.search(filter, 'newest').sort(EXPORT_ORDER[sort]);

    const now = new Date();
    const rows: Array<Array<string | number>> = [HEADER];
    for (const ticket of tickets) {
      const minutes = repos.time.listByTicket(ticket.id).reduce((sum, entry) => sum + entry.minutes, 0);
      const billable = Math.ceil(minutes / BILLING_INCREMENT_MINUTES) * BILLING_INCREMENT_MINUTES;
      rows.push([
        ticket.id,
        ticket.title,
        STATUS_LABELS[ticket.status],
        PRIORITY_LABELS[ticket.priority],
        ticket.assigneeId ? (repos.users.findById(ticket.assigneeId)?.name ?? ticket.assigneeId) : '',
        ticket.requester,
        ticket.labels.join(' '),
        ticket.createdAt,
        ticket.slaDueAt,
        SLA_STATE_LABELS[slaState(ticket, now)],
        minutes,
        formatHours(billable),
      ]);
    }

    const day = FILE_DAY.format();
    return {
      text: toCsv(rows),
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="tickets-${day}.csv"`,
      },
    };
  });
}
