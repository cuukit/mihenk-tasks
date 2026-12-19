// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { billingReport, createTicket, logTime, startServer, type TestServer } from './support.ts';

describe('tickets with only non-billable time in the billing report', () => {
  let server: TestServer;

  beforeEach(async () => {
    server = await startServer({ seed: false });
  });

  afterEach(async () => {
    await server.close();
  });

  it('have no row', async () => {
    const training = await createTicket(server, { title: 'Training on the new printers' });
    const billed = await createTicket(server, { title: 'Docking station' });
    await logTime(server, training.id, { duration: '2h', date: '2026-03-03', billable: false });
    await logTime(server, training.id, { duration: '45m', date: '2026-03-04', billable: false });
    await logTime(server, billed.id, { duration: '1h', date: '2026-03-04', billable: true });

    const report = await billingReport(server, '2026-03');
    expect(report.rows.map((row) => row.ticketId)).toEqual([billed.id]);
  });

  it('only count the month asked for', async () => {
    const ticket = await createTicket(server);
    await logTime(server, ticket.id, { duration: '1h', date: '2026-02-27', billable: true });
    await logTime(server, ticket.id, { duration: '30m', date: '2026-03-02', billable: false });

    expect((await billingReport(server, '2026-03')).rows).toEqual([]);
    expect((await billingReport(server, '2026-02')).rows.map((row) => row.ticketId)).toEqual([ticket.id]);
  });
});
