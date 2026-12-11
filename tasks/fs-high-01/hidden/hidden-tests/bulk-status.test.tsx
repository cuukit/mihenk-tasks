// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { apiRequest, createTicket, renderApp, startServer, TEST_NOW, type TestServer } from '../tests/support/harness.tsx';

let server: TestServer;

beforeEach(async () => {
  server = await startServer({ seed: false });
});

afterEach(async () => {
  await server.close();
});

async function ticketWithStatus(title: string, status?: string) {
  const ticket = await createTicket(server, { title });
  if (status) {
    const res = await apiRequest(server, 'PATCH', `/api/tickets/${ticket.id}`, { status });
    expect(res.status).toBe(200);
  }
  return ticket.id;
}

async function get(id: number) {
  return (await apiRequest(server, 'GET', `/api/tickets/${id}`)).body;
}

describe('POST /api/tickets/bulk-status', () => {
  it('moves every ticket it can and reports the rest', async () => {
    const open = await ticketWithStatus('Open one');
    const working = await ticketWithStatus('Working one', 'in_progress');
    const closed = await ticketWithStatus('Closed one', 'closed');
    const closedBefore = await get(closed);
    server.clock.advance(5 * 60_000);

    const res = await apiRequest(server, 'POST', '/api/tickets/bulk-status', {
      ids: [open, working, closed, 999, open],
      status: 'resolved',
    });

    expect(res.status).toBe(200);
    expect(res.body.updated).toEqual([open, working]);
    expect(res.body.failed).toEqual([
      { id: closed, code: 'invalid_transition', message: expect.any(String) },
      { id: 999, code: 'not_found', message: expect.any(String) },
    ]);

    const later = '2026-03-10T12:05:00.000Z';
    expect(await get(open)).toMatchObject({ status: 'resolved', resolvedAt: later, updatedAt: later });
    expect(await get(working)).toMatchObject({ status: 'resolved', resolvedAt: later, updatedAt: later });
    expect(await get(closed)).toEqual(closedBefore);
  });

  it('follows the workflow when reopening', async () => {
    const resolved = await ticketWithStatus('Resolved one', 'resolved');
    const res = await apiRequest(server, 'POST', '/api/tickets/bulk-status', { ids: [resolved], status: 'open' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ updated: [resolved], failed: [] });
    expect(await get(resolved)).toMatchObject({ status: 'open', resolvedAt: null });
  });

  it('counts a ticket that already has the status as updated', async () => {
    const done = await ticketWithStatus('Already resolved', 'resolved');
    const open = await ticketWithStatus('Still open');
    const res = await apiRequest(server, 'POST', '/api/tickets/bulk-status', { ids: [done, open], status: 'resolved' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ updated: [done, open], failed: [] });
    expect(await get(done)).toMatchObject({ status: 'resolved', resolvedAt: TEST_NOW });
  });

  it('has the same effects as changing each ticket on its own', async () => {
    const first = await ticketWithStatus('First outage ticket');
    const second = await ticketWithStatus('Second outage ticket');
    await apiRequest(server, 'POST', `/api/tickets/${first}/comments`, { body: 'The switch was replaced.' }, { userId: 'u3' });
    const res = await apiRequest(server, 'POST', '/api/tickets/bulk-status', { ids: [first, second], status: 'resolved' }, { userId: 'u2' });
    expect(res.body.updated).toEqual([first, second]);

    for (const id of [first, second]) {
      const history = (await apiRequest(server, 'GET', `/api/tickets/${id}/activity`)).body;
      expect(history[history.length - 1]).toMatchObject({ kind: 'status', actorId: 'u2', from: 'open', to: 'resolved' });
      const emails = (await apiRequest(server, 'GET', `/api/outbox?ticketId=${id}`)).body;
      expect(emails[0].subject).toMatch(/^Resolved: \[#\d+\] /);
    }
    const firstEmails = (await apiRequest(server, 'GET', `/api/outbox?ticketId=${first}`)).body;
    expect(firstEmails[0].body).toContain('The switch was replaced.');
  });

  it('accepts up to 50 tickets', async () => {
    const id = await ticketWithStatus('Only real one');
    const ids = [id, ...Array.from({ length: 49 }, (_, i) => 1000 + i)];
    const res = await apiRequest(server, 'POST', '/api/tickets/bulk-status', { ids, status: 'closed' });
    expect(res.status).toBe(200);
    expect(res.body.updated).toEqual([id]);
    expect(res.body.failed).toHaveLength(49);
  });

  it.each([
    ['no tickets', { ids: [], status: 'closed' }, 'ids'],
    ['more than 50 tickets', { ids: Array.from({ length: 51 }, (_, i) => i + 1), status: 'closed' }, 'ids'],
    ['ids that are not ticket numbers', { ids: ['one'], status: 'closed' }, 'ids'],
    ['no ids at all', { status: 'closed' }, 'ids'],
    ['an unknown status', { ids: [1], status: 'done' }, 'status'],
  ])('refuses %s and changes nothing', async (_, body, field) => {
    const id = await ticketWithStatus('Untouched');
    const res = await apiRequest(server, 'POST', '/api/tickets/bulk-status', body);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('validation_failed');
    expect(typeof res.body.error.fields[field]).toBe('string');
    expect(await get(id)).toMatchObject({ status: 'open', updatedAt: TEST_NOW });
  });
});

describe('changing the status of several tickets from the list', () => {
  async function rowOf(title: string) {
    const table = await screen.findByRole('table', { name: 'Tickets' });
    return within(table).getByRole('row', { name: new RegExp(title) });
  }

  it('applies the new status to the selected tickets and reports what could not change', async () => {
    const printer = await ticketWithStatus('Printer jam');
    const vpn = await ticketWithStatus('VPN down');
    await ticketWithStatus('Old laptop', 'closed');
    await ticketWithStatus('Not selected');
    const { user } = renderApp(server);

    await screen.findByRole('table', { name: 'Tickets' });
    expect(screen.queryByRole('button', { name: 'Apply' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: 'Select Printer jam' }));
    expect(await screen.findByText('1 selected')).toBeInTheDocument();
    await user.click(screen.getByRole('checkbox', { name: 'Select VPN down' }));
    await user.click(screen.getByRole('checkbox', { name: 'Select Old laptop' }));
    expect(screen.getByText('3 selected')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('New status'), 'In progress');
    await user.click(screen.getByRole('button', { name: 'Apply' }));

    await expect
      .poll(() => screen.queryAllByRole('status').map((el) => el.textContent?.trim()))
      .toContain('Updated 2 tickets. 1 could not be updated.');
    await expect.poll(async () => (await rowOf('Printer jam')).textContent).toContain('In progress');
    expect(await rowOf('VPN down')).toHaveTextContent('In progress');
    expect(await rowOf('Old laptop')).toHaveTextContent('Closed');
    expect(await rowOf('Not selected')).toHaveTextContent('Open');

    for (const box of screen.getAllByRole('checkbox')) expect(box).not.toBeChecked();
    expect(screen.queryByRole('button', { name: 'Apply' })).not.toBeInTheDocument();

    expect((await get(printer)).status).toBe('in_progress');
    expect((await get(vpn)).status).toBe('in_progress');
  });

  it('says how many were updated when all of them could change', async () => {
    const id = await ticketWithStatus('Lonely ticket');
    const { user } = renderApp(server);
    await user.click(await screen.findByRole('checkbox', { name: 'Select Lonely ticket' }));
    await user.selectOptions(screen.getByLabelText('New status'), 'Resolved');
    await user.click(screen.getByRole('button', { name: 'Apply' }));

    await expect
      .poll(() => screen.queryAllByRole('status').map((el) => el.textContent?.trim()))
      .toContain('Updated 1 ticket.');
    expect(screen.queryByText(/could not be updated/)).not.toBeInTheDocument();
    expect((await get(id)).status).toBe('resolved');
  });
});
