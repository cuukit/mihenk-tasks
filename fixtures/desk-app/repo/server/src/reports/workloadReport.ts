// Who is carrying what. Leads look at it before handing out new tickets, so only active people are listed.
import type { WorkloadReport, WorkloadRow } from '../../../shared/reports.ts';
import { slaState } from '../../../shared/sla.ts';
import { isDone } from '../../../shared/status.ts';
import type { MemoryDb } from '../repositories/memory/db.ts';
import { inMonth } from './month.ts';

export function buildWorkloadReport(db: MemoryDb, month: string): WorkloadReport {
  var now = new Date();
  var rows: WorkloadRow[] = [];
  db.users.forEach(function (user) {
    if (!user.active) return;
    rows.push({ userId: user.id, name: user.name, open: 0, breached: 0, minutesThisMonth: 0 });
  });
  rows.sort(function (a, b) {
    return a.name.localeCompare(b.name);
  });
  var byUser = new Map(
    rows.map(function (row) {
      return [row.userId, row] as const;
    }),
  );

  db.tickets.forEach(function (ticket) {
    if (isDone(ticket.status) || ticket.assigneeId === null) return;
    var row = byUser.get(ticket.assigneeId);
    if (!row) return;
    row.open += 1;
    if (slaState(ticket, now) === 'breached') row.breached += 1;
  });
  db.timeEntries.forEach(function (entry) {
    var row = byUser.get(entry.userId);
    if (row && inMonth(entry.date, month)) row.minutesThisMonth += entry.minutes;
  });
  return { month: month, rows: rows };
}
