// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApiClient } from '../web/src/api/client.ts';
import { App } from '../web/src/App.tsx';
import { apiRequest, createTicket, startServer, TEST_NOW, type TestServer } from '../tests/support/harness.tsx';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

let server: TestServer;

beforeEach(async () => {
  server = await startServer({ seed: false });
});

afterEach(async () => {
  await server.close();
});

/** The app on a computer whose clock is `offsetMs` away from the server's. */
function renderOnComputerClock(offsetMs: number, path: string) {
  const user = userEvent.setup();
  const client = createApiClient({ baseUrl: server.baseUrl, userId: 'u1' });
  render(<App client={client} initialPath={path} clock={() => new Date(server.clock.now().getTime() + offsetMs)} />);
  return { user };
}

describe('SLA fields in the API', () => {
  it('come with a new ticket, a single ticket and the list', async () => {
    const created = await apiRequest(server, 'POST', '/api/tickets', {
      title: 'Phones down on floor 2',
      description: 'No dial tone.',
      requester: 'emre@acme.example',
      priority: 'urgent',
    });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ slaState: 'on_track', slaRemainingMs: 4 * HOUR });

    server.clock.advance(3 * HOUR + 20 * MINUTE);
    const one = await apiRequest(server, 'GET', `/api/tickets/${created.body.id}`);
    expect(one.body).toMatchObject({ slaState: 'due_soon', slaRemainingMs: 40 * MINUTE });

    server.clock.advance(HOUR);
    const list = await apiRequest(server, 'GET', '/api/tickets');
    expect(list.body.items[0]).toMatchObject({ slaState: 'breached', slaRemainingMs: -20 * MINUTE });
    expect(list.body.items[0].slaDueAt).toBe(created.body.slaDueAt);
  });

  it('come with an update and follow the status', async () => {
    const ticket = await createTicket(server, { priority: 'high' });
    server.clock.advance(2 * HOUR);
    const edited = await apiRequest(server, 'PATCH', `/api/tickets/${ticket.id}`, { title: 'Phones down on floor 3' });
    expect(edited.body).toMatchObject({ slaState: 'on_track', slaRemainingMs: 6 * HOUR });

    const resolved = await apiRequest(server, 'PATCH', `/api/tickets/${ticket.id}`, { status: 'resolved' });
    expect(resolved.body.slaState).toBe('met');

    const late = await createTicket(server, { priority: 'urgent' });
    server.clock.advance(5 * HOUR);
    const lateResolved = await apiRequest(server, 'PATCH', `/api/tickets/${late.id}`, { status: 'resolved' });
    expect(lateResolved.body.slaState).toBe('breached');
    server.clock.advance(HOUR);
    const reopened = await apiRequest(server, 'PATCH', `/api/tickets/${late.id}`, { status: 'open' });
    expect(reopened.body).toMatchObject({ slaState: 'breached', slaRemainingMs: -2 * HOUR });
  });

  it('keep the SLA target where it was set', async () => {
    const ticket = await createTicket(server, { priority: 'low' });
    const changed = await apiRequest(server, 'PATCH', `/api/tickets/${ticket.id}`, { priority: 'urgent' });
    expect(changed.body.slaDueAt).toBe(ticket.slaDueAt);
    expect(changed.body).toMatchObject({ slaState: 'on_track', slaRemainingMs: 72 * HOUR });
    expect(Date.parse(changed.body.slaDueAt) - Date.parse(TEST_NOW)).toBe(72 * HOUR);
  });
});

describe('what the app shows', () => {
  it('shows the server SLA on the list when the computer clock is behind', async () => {
    await createTicket(server, { title: 'Phones down', priority: 'urgent' });
    await createTicket(server, { title: 'Printer jam', priority: 'normal' });
    server.clock.advance(4 * HOUR + 10 * MINUTE);
    renderOnComputerClock(-3 * HOUR, '/tickets');

    const table = await screen.findByRole('table', { name: 'Tickets' });
    const phones = within(table).getByRole('row', { name: /Phones down/ });
    expect(phones).toHaveTextContent('Breached');
    expect(phones).not.toHaveTextContent('Due in');
    expect(within(table).getByRole('row', { name: /Printer jam/ })).toHaveTextContent('Due in 19h 50m');
  });

  it('shows the server SLA on the ticket page when the computer clock is ahead', async () => {
    const ticket = await createTicket(server, { title: 'Phones down', priority: 'urgent' });
    server.clock.advance(HOUR);
    const { user } = renderOnComputerClock(5 * HOUR, `/tickets/${ticket.id}`);

    await screen.findByRole('heading', { level: 1, name: 'Phones down' });
    expect(await screen.findByText('Due in 3h')).toBeInTheDocument();
    expect(screen.queryByText('Breached')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Resolve' }));
    expect(await screen.findByText('Met')).toBeInTheDocument();
  });
});
