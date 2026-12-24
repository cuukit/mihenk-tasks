// The reports Finance and Support Operations read every month.
import type { Priority } from './types.ts';

/** A report month, "2026-03". */
export const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export interface SlaReportRow {
  priority: Priority;
  resolved: number;
  met: number;
  breached: number;
}

export interface SlaReport {
  month: string;
  rows: SlaReportRow[];
}

export interface BillingReportRow {
  ticketId: number;
  title: string;
  requester: string;
  billableMinutes: number;
}

export interface BillingReport {
  month: string;
  rows: BillingReportRow[];
  totalBillableMinutes: number;
}

export interface WorkloadRow {
  userId: string;
  name: string;
  open: number;
  breached: number;
  minutesThisMonth: number;
}

export interface WorkloadReport {
  month: string;
  rows: WorkloadRow[];
}
