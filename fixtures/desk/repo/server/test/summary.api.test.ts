import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { startApi, validTicket, type TestApi } from './helpers.ts';

describe('dashboard summary', () => {
  let api: TestApi;

  beforeEach(async () => {
    api = await startApi();
  });

  afterEach(async () => {
    await api.close();
  });

  it('counts the tickets that are not done', async () => {
    await api.request('POST', '/api/tickets', { ...validTicket, assigneeId: 'u1' });
    const working = (await api.request('POST', '/api/tickets', validTicket)).body.id;
    await api.request('PATCH', `/api/tickets/${working}`, { status: 'in_progress' });
    const done = (await api.request('POST', '/api/tickets', validTicket)).body.id;
    await api.request('PATCH', `/api/tickets/${done}`, { status: 'closed' });

    const res = await api.request('GET', '/api/summary');
    assert.deepEqual(res.body, { open: 1, inProgress: 1, unassigned: 1, dueSoon: 0, breached: 0 });
  });

  it('follows every change to a ticket', async () => {
    assert.equal((await api.request('GET', '/api/summary')).body.open, 0);
    const id = (await api.request('POST', '/api/tickets', validTicket)).body.id;
    assert.equal((await api.request('GET', '/api/summary')).body.open, 1);
    await api.request('PATCH', `/api/tickets/${id}`, { status: 'resolved' });
    assert.equal((await api.request('GET', '/api/summary')).body.open, 0);
  });

  it('counts targets that are close or missed', async () => {
    api.clock.set('2026-03-09T09:00:00.000Z');
    await api.request('POST', '/api/tickets', { ...validTicket, priority: 'urgent' });
    api.clock.set('2026-03-10T11:30:00.000Z');
    await api.request('POST', '/api/tickets', { ...validTicket, priority: 'urgent' });
    api.clock.set('2026-03-10T15:30:00.000Z');
    await api.request('POST', '/api/tickets', { ...validTicket, priority: 'low' });

    const res = await api.request('GET', '/api/summary');
    assert.deepEqual(res.body, { open: 3, inProgress: 0, unassigned: 3, dueSoon: 1, breached: 1 });
  });
});
