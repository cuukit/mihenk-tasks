// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { apiRequest, createTicket, entriesOf, startServer, type TestServer } from './support.ts';

describe('the billable flag of a time entry', () => {
  let server: TestServer;

  beforeEach(async () => {
    server = await startServer({ seed: false });
  });

  afterEach(async () => {
    await server.close();
  });

  it('is true when the entry is logged without it', async () => {
    const ticket = await createTicket(server);
    const res = await apiRequest(server, 'POST', `/api/tickets/${ticket.id}/time`, { duration: '30m', date: '2026-03-09' });
    expect(res.status).toBe(201);
    expect(res.body.billable).toBe(true);
    expect(await entriesOf(server, ticket.id)).toEqual([expect.objectContaining({ minutes: 30, billable: true })]);
  });

  it('is taken from the body when given', async () => {
    const ticket = await createTicket(server);
    const off = await apiRequest(server, 'POST', `/api/tickets/${ticket.id}/time`, { duration: '30m', date: '2026-03-09', billable: false });
    expect(off.status).toBe(201);
    expect(off.body.billable).toBe(false);
    const on = await apiRequest(server, 'POST', `/api/tickets/${ticket.id}/time`, { duration: '15m', date: '2026-03-09', billable: true });
    expect(on.body.billable).toBe(true);
    expect((await entriesOf(server, ticket.id)).map((entry) => [entry.minutes, entry.billable])).toEqual([
      [30, false],
      [15, true],
    ]);
  });

  it('must be true or false', async () => {
    const ticket = await createTicket(server);
    for (const billable of ['no', 0, null, 'false']) {
      const res = await apiRequest(server, 'POST', `/api/tickets/${ticket.id}/time`, { duration: '30m', date: '2026-03-09', billable });
      expect(res.status, JSON.stringify(billable)).toBe(400);
      expect(res.body.error.code).toBe('validation_failed');
      expect(res.body.error.fields.billable).toBe('Billable must be true or false.');
    }
    expect(await entriesOf(server, ticket.id)).toEqual([]);
  });
});
