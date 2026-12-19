// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { billingReport, createTicket, logTime, startServer, type TestServer } from './support.ts';

describe('the billing report and non-billable time', () => {
  let server: TestServer;

  beforeEach(async () => {
    server = await startServer({ seed: false });
  });

  afterEach(async () => {
    await server.close();
  });

  it('bills only the billable entries, each rounded up on its own', async () => {
    const ticket = await createTicket(server, { title: 'Badge printer offline' });
    await logTime(server, ticket.id, { duration: '20m', date: '2026-03-02', billable: true });
    await logTime(server, ticket.id, { duration: '20m', date: '2026-03-03', billable: true });
    await logTime(server, ticket.id, { duration: '50m', date: '2026-03-04', billable: false });

    const report = await billingReport(server, '2026-03');
    // 20m and 20m are billed as 30m each; the 50m are not billed at all.
    expect(report.rows).toEqual([expect.objectContaining({ ticketId: ticket.id, billableMinutes: 60 })]);
    expect(report.totalBillableMinutes).toBe(60);
  });

  it('adds up the billable time of several tickets', async () => {
    const first = await createTicket(server, { title: 'VPN drops' });
    const second = await createTicket(server, { title: 'Monitor flickers' });
    await logTime(server, first.id, { duration: '1h 10m', date: '2026-03-05', billable: true });
    await logTime(server, first.id, { duration: '3h', date: '2026-03-05', billable: false });
    await logTime(server, second.id, { duration: '5m', date: '2026-03-06', billable: true });
    await logTime(server, second.id, { duration: '5m', date: '2026-03-06', billable: false });

    const report = await billingReport(server, '2026-03');
    const minutes = Object.fromEntries(report.rows.map((row) => [row.ticketId, row.billableMinutes]));
    expect(minutes[first.id]).toBe(75);
    expect(minutes[second.id]).toBe(15);
    expect(report.totalBillableMinutes).toBe(90);
  });
});
