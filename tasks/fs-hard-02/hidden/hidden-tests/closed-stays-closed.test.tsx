// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { apiRequest, createTicket, renderApp, startServer, TEST_NOW, type TestServer } from '../tests/support/harness.tsx';

let server: TestServer;
const asRequester = { headers: { 'X-Requester-Email': 'emre@acme.example' } };

beforeEach(async () => {
  server = await startServer({ seed: false });
});

afterEach(async () => {
  await server.close();
});

async function ticketIn(status: 'resolved' | 'closed', fields: Record<string, unknown> = {}) {
  const ticket = await createTicket(server, { requester: 'emre@acme.example', ...fields });
  const res = await apiRequest(server, 'PATCH', `/api/tickets/${ticket.id}`, { status });
  expect(res.status).toBe(200);
  return res.body;
}

async function portal(method: string, path: string) {
  const res = await fetch(`${server.baseUrl}${path}`, { method, headers: asRequester.headers });
  return { status: res.status, body: await res.json() };
}

describe('a closed ticket', () => {
  it('cannot be reopened through the API', async () => {
    const closed = await ticketIn('closed');
    for (const status of ['open', 'in_progress', 'resolved']) {
      const res = await apiRequest(server, 'PATCH', `/api/tickets/${closed.id}`, { status });
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('invalid_transition');
    }
    const same = await apiRequest(server, 'PATCH', `/api/tickets/${closed.id}`, { status: 'closed', title: 'Still closed ticket' });
    expect(same.status).toBe(200);
    expect((await apiRequest(server, 'GET', `/api/tickets/${closed.id}`)).body.status).toBe('closed');
  });

  it('cannot be reopened from the portal', async () => {
    const closed = await ticketIn('closed');
    const view = await portal('GET', `/api/portal/tickets/${closed.id}`);
    expect(view.status).toBe(200);
    expect(view.body.canReopen).toBe(false);
    const res = await portal('POST', `/api/portal/tickets/${closed.id}/reopen`);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('invalid_transition');
    expect((await apiRequest(server, 'GET', `/api/tickets/${closed.id}`)).body.status).toBe('closed');
  });

  it('offers a follow-up instead of reopening on its page', async () => {
    const closed = await ticketIn('closed');
    renderApp(server, { path: `/tickets/${closed.id}` });
    expect(await screen.findByRole('button', { name: 'Create follow-up' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reopen' })).not.toBeInTheDocument();
  });
});

describe('a resolved ticket', () => {
  it('can still be reopened or closed by the desk', async () => {
    const resolved = await ticketIn('resolved');
    const reopened = await apiRequest(server, 'PATCH', `/api/tickets/${resolved.id}`, { status: 'open' });
    expect(reopened.status).toBe(200);
    expect(reopened.body.resolvedAt).toBeNull();
    const again = await ticketIn('resolved');
    const closed = await apiRequest(server, 'PATCH', `/api/tickets/${again.id}`, { status: 'closed' });
    expect(closed.status).toBe(200);
  });

  it('can still be reopened by the requester', async () => {
    const resolved = await ticketIn('resolved');
    expect((await portal('GET', `/api/portal/tickets/${resolved.id}`)).body.canReopen).toBe(true);
    const res = await portal('POST', `/api/portal/tickets/${resolved.id}/reopen`);
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('open');
  });

  it('keeps its buttons and gets no follow-up button', async () => {
    const resolved = await ticketIn('resolved');
    renderApp(server, { path: `/tickets/${resolved.id}` });
    const actions = await screen.findByRole('group', { name: 'Change status' });
    expect(within(actions).getByRole('button', { name: 'Reopen' })).toBeInTheDocument();
    expect(within(actions).getByRole('button', { name: 'Close' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Create follow-up' })).not.toBeInTheDocument();
  });

  it('cannot get a follow-up, and neither can an open ticket', async () => {
    const resolved = await ticketIn('resolved');
    const open = await createTicket(server, { title: 'Still open' });
    for (const id of [resolved.id, open.id]) {
      const res = await apiRequest(server, 'POST', `/api/tickets/${id}/follow-up`);
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('invalid_transition');
    }
    expect((await apiRequest(server, 'GET', '/api/tickets')).body.total).toBe(2);
  });
});

describe('follow-ups', () => {
  it('copies what matters and points back', async () => {
    const closed = await ticketIn('closed', {
      title: 'Scanner jams on duplex',
      description: 'Jams every second page.',
      priority: 'high',
      labels: ['hardware', 'print'],
      assigneeId: 'u2',
    });
    const res = await apiRequest(server, 'POST', `/api/tickets/${closed.id}/follow-up`);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: `Follow-up to #${closed.id}: Scanner jams on duplex`,
      description: 'Jams every second page.',
      requester: 'emre@acme.example',
      priority: 'high',
      labels: ['hardware', 'print'],
      status: 'open',
      assigneeId: null,
      resolvedAt: null,
      followUpOf: closed.id,
      createdAt: TEST_NOW,
    });
    expect(res.body.id).not.toBe(closed.id);
    expect(Date.parse(res.body.slaDueAt) - Date.parse(TEST_NOW)).toBe(Date.parse(closed.slaDueAt) - Date.parse(closed.createdAt));

    const old = (await apiRequest(server, 'GET', `/api/tickets/${closed.id}`)).body;
    expect(old).toMatchObject({ status: 'closed', followUpOf: null, title: 'Scanner jams on duplex' });
    const listed = (await apiRequest(server, 'GET', '/api/tickets?sort=oldest')).body.items;
    expect(listed.map((t: { followUpOf: number | null }) => t.followUpOf)).toEqual([null, closed.id]);
  });

  it('is created from the closed ticket page and links back', async () => {
    const closed = await ticketIn('closed', { title: 'Scanner jams on duplex' });
    const { user } = renderApp(server, { path: `/tickets/${closed.id}` });
    await user.click(await screen.findByRole('button', { name: 'Create follow-up' }));

    expect(await screen.findByRole('heading', { level: 1, name: `Follow-up to #${closed.id}: Scanner jams on duplex` })).toBeInTheDocument();
    const back = screen.getByRole('link', { name: `Follow-up to #${closed.id}` });
    await user.click(back);
    expect(await screen.findByRole('heading', { level: 1, name: 'Scanner jams on duplex' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /^Follow-up to #/ })).not.toBeInTheDocument();
  });
});
