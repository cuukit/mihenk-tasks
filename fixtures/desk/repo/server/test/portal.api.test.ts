import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { startApi, validTicket, type TestApi } from './helpers.ts';

describe('requester portal API', () => {
  let api: TestApi;
  let ticketId: number;
  const asRequester = { 'X-Requester-Email': 'Sam@Acme.example', 'X-User-Id': '' };

  beforeEach(async () => {
    api = await startApi();
    ticketId = (await api.request('POST', '/api/tickets', validTicket)).body.id;
  });

  afterEach(async () => {
    await api.close();
  });

  it('shows the requester their ticket and the replies, with the agents named', async () => {
    await api.request('POST', `/api/tickets/${ticketId}/comments`, { body: 'Can you send a photo?' }, { 'X-User-Id': 'u2' });
    const res = await api.request('GET', `/api/portal/tickets/${ticketId}`, undefined, asRequester);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, {
      id: ticketId,
      title: 'Monitor flickers',
      status: 'open',
      createdAt: '2026-03-10T12:00:00.000Z',
      replyCount: 1,
      replies: [{ author: 'Grace Hopper', body: 'Can you send a photo?', createdAt: '2026-03-10T12:00:00.000Z' }],
      canReopen: false,
      billableMinutes: 0,
    });
  });

  it('tells the requester what the ticket is billed so far', async () => {
    await api.request('POST', `/api/tickets/${ticketId}/time`, { duration: '1h 10m', date: '2026-03-10' }, { 'X-User-Id': 'u2' });
    const res = await api.request('GET', `/api/portal/tickets/${ticketId}`, undefined, asRequester);
    assert.equal(res.body.billableMinutes, 75);
  });

  it('hides tickets from anyone but their requester', async () => {
    const other = await api.request('GET', `/api/portal/tickets/${ticketId}`, undefined, { 'X-Requester-Email': 'eve@acme.example' });
    assert.equal(other.status, 404);
    const nobody = await api.request('GET', `/api/portal/tickets/${ticketId}`, undefined, { 'X-User-Id': '' });
    assert.equal(nobody.status, 404);
  });

  it('lets the requester reopen a resolved ticket', async () => {
    await api.request('PATCH', `/api/tickets/${ticketId}`, { status: 'resolved' });
    api.clock.advance(60_000);
    const res = await api.request('POST', `/api/portal/tickets/${ticketId}/reopen`, undefined, asRequester);
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'open');
    const ticket = await api.request('GET', `/api/tickets/${ticketId}`);
    assert.equal(ticket.body.resolvedAt, null);
    assert.equal(ticket.body.updatedAt, '2026-03-10T12:01:00.000Z');
  });

  it('lets the requester reopen a closed ticket', async () => {
    await api.request('PATCH', `/api/tickets/${ticketId}`, { status: 'closed' });
    const view = await api.request('GET', `/api/portal/tickets/${ticketId}`, undefined, asRequester);
    assert.equal(view.body.canReopen, true);
    const res = await api.request('POST', `/api/portal/tickets/${ticketId}/reopen`, undefined, asRequester);
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'open');
  });

  it('refuses to reopen a ticket that is still open', async () => {
    const res = await api.request('POST', `/api/portal/tickets/${ticketId}/reopen`, undefined, asRequester);
    assert.equal(res.status, 409);
    assert.equal(res.body.error.code, 'invalid_transition');
  });

  it('records a reopening without an agent in the history', async () => {
    await api.request('PATCH', `/api/tickets/${ticketId}`, { status: 'resolved' });
    await api.request('POST', `/api/portal/tickets/${ticketId}/reopen`, undefined, asRequester);
    const history = await api.request('GET', `/api/tickets/${ticketId}/activity`);
    const last = history.body[history.body.length - 1];
    assert.deepEqual([last.kind, last.actorId, last.from, last.to], ['status', null, 'resolved', 'open']);
  });
});
