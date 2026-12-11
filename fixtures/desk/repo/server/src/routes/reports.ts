import type { Router } from '../http/router.ts';
import type { MemoryDb } from '../repositories/memory/db.ts';
import { buildBillingReport } from '../reports/billingReport.ts';
import { readMonth } from '../reports/month.ts';
import { buildSlaReport } from '../reports/slaReport.ts';
import { buildWorkloadReport } from '../reports/workloadReport.ts';

// Reports read the tables directly: they predate the repositories and nobody has moved them yet.
export function registerReportRoutes(router: Router, db: MemoryDb): void {
  router.get('/api/reports/sla', ({ query }) => ({ body: buildSlaReport(db, readMonth(query)) }));
  router.get('/api/reports/billing', ({ query }) => ({ body: buildBillingReport(db, readMonth(query)) }));
  router.get('/api/reports/workload', ({ query }) => ({ body: buildWorkloadReport(db, readMonth(query)) }));
}
