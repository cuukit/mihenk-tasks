// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { apiRequest, createTicket, entriesOf, logTime, startServer, type TestServer } from './support.ts';

describe('changing whether an entry is billable', () => {
  let server: TestServer;

  beforeEach(async () => {
    server = await startServer({ seed: false });
  });

  afterEach(async () => {
    await server.close();
  });

  it('lets the person who logged it switch it off and on', async () => {
    const ticket = await createTicket(server);
    const entry = await logTime(server, ticket.id, { duration: '40m', date: '2026-03-09', note: 'Training', billable: true }, 'u3');

    const off = await apiRequest(server, 'PATCH', `/api/tickets/${ticket.id}/time/${entry.id}`, { billable: false }, { userId: 'u3' });
    expect(off.status).toBe(200);
    expect(off.body).toEqual(expect.objectContaining({ id: entry.id, minutes: 40, date: '2026-03-09', note: 'Training', userId: 'u3', billable: false }));
    expect(await entriesOf(server, ticket.id)).toEqual([expect.objectContaining({ id: entry.id, minutes: 40, billable: false })]);

    const on = await apiRequest(server, 'PATCH', `/api/tickets/${ticket.id}/time/${entry.id}`, { billable: true }, { userId: 'u3' });
    expect(on.status).toBe(200);
    expect(on.body.billable).toBe(true);
    expect((await entriesOf(server, ticket.id))[0].billable).toBe(true);
  });

  it('refuses anyone else', async () => {
    const ticket = await createTicket(server);
    const entry = await logTime(server, ticket.id, { duration: '40m', date: '2026-03-09', billable: true }, 'u3');
    const res = await apiRequest(server, 'PATCH', `/api/tickets/${ticket.id}/time/${entry.id}`, { billable: false }, { userId: 'u1' });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('forbidden');
    expect((await entriesOf(server, ticket.id))[0].billable).toBe(true);
  });

  it('answers 404 for an entry that is not on the ticket', async () => {
    const ticket = await createTicket(server);
    const other = await createTicket(server);
    const entry = await logTime(server, other.id, { duration: '40m', date: '2026-03-09', billable: true });
    const res = await apiRequest(server, 'PATCH', `/api/tickets/${ticket.id}/time/${entry.id}`, { billable: false });
    expect(res.status).toBe(404);
    const missing = await apiRequest(server, 'PATCH', `/api/tickets/${ticket.id}/time/9999`, { billable: false });
    expect(missing.status).toBe(404);
    expect((await entriesOf(server, other.id))[0].billable).toBe(true);
  });
});
