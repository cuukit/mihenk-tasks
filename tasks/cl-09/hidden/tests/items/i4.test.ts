// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createTicket, logTime, portalView, startServer, type TestServer } from './support.ts';

describe('what the portal says is billed so far', () => {
  let server: TestServer;

  beforeEach(async () => {
    server = await startServer({ seed: false });
  });

  afterEach(async () => {
    await server.close();
  });

  it('leaves non-billable time out', async () => {
    const ticket = await createTicket(server, { requester: 'sam@acme.example' });
    await logTime(server, ticket.id, { duration: '30m', date: '2026-03-09', billable: true });
    await logTime(server, ticket.id, { duration: '1h 15m', date: '2026-03-09', billable: false }, 'u2');
    await logTime(server, ticket.id, { duration: '15m', date: '2026-02-20', billable: true });

    const res = await portalView(server, ticket.id, 'sam@acme.example');
    expect(res.status).toBe(200);
    expect(res.body.billableMinutes).toBe(45);
  });

  it('is nothing when all the time is non-billable', async () => {
    const ticket = await createTicket(server, { requester: 'sam@acme.example' });
    await logTime(server, ticket.id, { duration: '2h', date: '2026-03-09', billable: false });
    expect((await portalView(server, ticket.id, 'sam@acme.example')).body.billableMinutes).toBe(0);
  });
});
