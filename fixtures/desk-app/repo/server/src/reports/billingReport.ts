// Finance's monthly billing report: what each ticket costs the department that raised it.
import { billableMinutes } from '../../../shared/billing.ts';
import type { BillingReport, BillingReportRow } from '../../../shared/reports.ts';
import type { TimeEntry } from '../../../shared/types.ts';
import type { MemoryDb } from '../repositories/memory/db.ts';
import { inMonth } from './month.ts';

export function buildBillingReport(db: MemoryDb, month: string): BillingReport {
  var byTicket = new Map<number, TimeEntry[]>();
  db.timeEntries.forEach(function (entry) {
    if (!inMonth(entry.date, month)) return;
    var list = byTicket.get(entry.ticketId) || [];
    list.push(entry);
    byTicket.set(entry.ticketId, list);
  });

  var rows: BillingReportRow[] = [];
  var total = 0;
  byTicket.forEach(function (entries, ticketId) {
    var ticket = db.tickets.get(ticketId);
    if (!ticket) return;
    var minutes = billableMinutes(entries);
    total += minutes;
    rows.push({ ticketId: ticketId, title: ticket.title, requester: ticket.requester, billableMinutes: minutes });
  });
  rows.sort(function (a, b) {
    return a.ticketId - b.ticketId;
  });
  return { month: month, rows: rows, totalBillableMinutes: total };
}
