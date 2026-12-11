// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { apiRequest, createTicket, renderApp, startServer, TEST_NOW, type TestServer } from '../tests/support/harness.tsx';

const HOUR = 60 * 60 * 1000;
const servers: TestServer[] = [];

async function desk(now = TEST_NOW): Promise<TestServer> {
  const server = await startServer({ seed: false, now });
  servers.push(server);
  return server;
}

afterEach(async () => {
  while (servers.length > 0) await servers.pop()!.close();
});

async function exportOf(server: TestServer) {
  const res = await fetch(`${server.baseUrl}/api/tickets/export.csv`);
  expect(res.status).toBe(200);
  return { disposition: res.headers.get('content-disposition') ?? '', lines: (await res.text()).trimEnd().split(/\r?\n/) };
}

describe('the server follows its own clock', () => {
  it('names the export after its day and uses it for the SLA column', async () => {
    const server = await desk();
    await createTicket(server, { title: 'Phones down', priority: 'urgent' });
    const fresh = await exportOf(server);
    expect(fresh.disposition).toContain('tickets-2026-03-10.csv');
    expect(fresh.lines[1]).toContain(',On track,');

    server.clock.advance(4 * HOUR + 1);
    expect((await exportOf(server)).lines[1]).toContain(',Breached,');
  });

  it('shows this month in the reports when none is chosen', async () => {
    const server = await desk('2026-05-31T23:30:00.000Z');
    for (const report of ['sla', 'billing', 'workload']) {
      const res = await apiRequest(server, 'GET', `/api/reports/${report}`);
      expect(res.status).toBe(200);
      expect(res.body.month).toBe('2026-05');
    }
    server.clock.advance(HOUR);
    expect((await apiRequest(server, 'GET', '/api/reports/sla')).body.month).toBe('2026-06');
  });

  it('counts breaches in the workload report by its clock', async () => {
    const server = await desk();
    await createTicket(server, { title: 'Phones down', priority: 'urgent', assigneeId: 'u2' });
    const breached = async () =>
      (await apiRequest(server, 'GET', '/api/reports/workload?month=2026-03')).body.rows.find((r: { name: string }) => r.name === 'Grace Hopper').breached;
    expect(await breached()).toBe(0);
    server.clock.advance(5 * HOUR);
    expect(await breached()).toBe(1);
  });

  it('keeps the dashboard numbers for 30 seconds of its own time', async () => {
    const server = await desk();
    await createTicket(server, { title: 'Phones down', priority: 'urgent' });
    expect((await apiRequest(server, 'GET', '/api/summary')).body.breached).toBe(0);
    server.clock.advance(5 * HOUR);
    expect((await apiRequest(server, 'GET', '/api/summary')).body.breached).toBe(1);
  });

  it('logs time on its own day unless a date is given', async () => {
    const server = await desk('2026-03-10T23:59:00.000Z');
    const ticket = await createTicket(server);
    const entry = await apiRequest(server, 'POST', `/api/tickets/${ticket.id}/time`, { duration: '30m' });
    expect(entry.status).toBe(201);
    expect(entry.body.date).toBe('2026-03-10');
    const dated = await apiRequest(server, 'POST', `/api/tickets/${ticket.id}/time`, { duration: '30m', date: '2026-03-02' });
    expect(dated.body.date).toBe('2026-03-02');
  });

  it('queues emails at its own time', async () => {
    const server = await desk();
    const ticket = await createTicket(server, { requester: 'emre@acme.example' });
    server.clock.advance(90 * 60 * 1000);
    await apiRequest(server, 'POST', `/api/tickets/${ticket.id}/comments`, { body: 'On it.' }, { userId: 'u2' });
    const emails = (await apiRequest(server, 'GET', `/api/outbox?ticketId=${ticket.id}`)).body;
    expect(emails[0].queuedAt).toBe('2026-03-10T13:30:00.000Z');
  });

  it('keeps two desks in one process apart', async () => {
    const march = await desk('2026-03-10T12:00:00.000Z');
    const july = await desk('2026-07-21T08:00:00.000Z');
    const a = await createTicket(march);
    const b = await createTicket(july);

    const [marchEntry, julyEntry] = await Promise.all([
      apiRequest(march, 'POST', `/api/tickets/${a.id}/time`, { duration: '15m' }),
      apiRequest(july, 'POST', `/api/tickets/${b.id}/time`, { duration: '15m' }),
    ]);
    expect(marchEntry.body.date).toBe('2026-03-10');
    expect(julyEntry.body.date).toBe('2026-07-21');
    expect((await exportOf(march)).disposition).toContain('tickets-2026-03-10.csv');
    expect((await exportOf(july)).disposition).toContain('tickets-2026-07-21.csv');
    expect((await apiRequest(march, 'GET', '/api/reports/billing')).body.month).toBe('2026-03');
    expect((await apiRequest(july, 'GET', '/api/reports/billing')).body.month).toBe('2026-07');
    expect((await apiRequest(march, 'GET', '/api/reports/sla')).body.month).toBe('2026-03');
  });
});

describe('the app follows the clock it was given', () => {
  it('starts the Log time form on its day', async () => {
    const server = await desk('2026-03-10T23:59:00.000Z');
    const ticket = await createTicket(server);
    renderApp(server, { path: `/tickets/${ticket.id}` });
    expect(await screen.findByLabelText('Date')).toHaveValue('2026-03-10');
  });

  it('opens the Reports page on its month', async () => {
    const server = await desk('2026-05-31T23:30:00.000Z');
    renderApp(server, { path: '/reports' });
    expect(await screen.findByLabelText('Month')).toHaveValue('2026-05');
  });

  it('says how long ago things happened by its clock', async () => {
    const server = await desk();
    const ticket = await createTicket(server, { title: 'Phones down' });
    server.clock.advance(3 * HOUR);
    renderApp(server, { path: `/tickets/${ticket.id}` });
    const history = await screen.findByRole('list', { name: 'History' });
    await expect.poll(() => history.textContent).toContain('3 hours ago');
  });

  it('dates the dashboard numbers by its clock', async () => {
    const server = await desk();
    renderApp(server, { path: '/dashboard' });
    await screen.findByRole('list', { name: 'Tickets that are not done' });
    const updated = screen.getByText(/^Updated /);
    expect(updated).toHaveTextContent('10 Mar 2026');
    expect(within(updated).queryByText(/Dec/)).toBeNull();
  });
});
