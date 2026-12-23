// Support Operations' monthly SLA report. The service credits are computed from it.
import { PRIORITIES } from '../../../shared/types.ts';
import type { SlaReport, SlaReportRow } from '../../../shared/reports.ts';
import { slaState } from '../../../shared/sla.ts';
import type { MemoryDb } from '../repositories/memory/db.ts';
import { inMonth } from './month.ts';

export function buildSlaReport(db: MemoryDb, month: string): SlaReport {
  var rows: SlaReportRow[] = [];
  var order = PRIORITIES.slice().reverse();
  for (var i = 0; i < order.length; i++) {
    rows.push({ priority: order[i], resolved: 0, met: 0, breached: 0 });
  }
  db.tickets.forEach(function (ticket) {
    if (ticket.resolvedAt === null || !inMonth(ticket.resolvedAt, month)) return;
    var row = rows.find(function (r) {
      return r.priority === ticket.priority;
    })!;
    row.resolved += 1;
    if (slaState(ticket, new Date(ticket.resolvedAt)) === 'met') row.met += 1;
    else row.breached += 1;
  });
  return { month: month, rows: rows };
}
