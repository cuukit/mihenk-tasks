import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { startApi, validTicket, type TestApi } from './helpers.ts';

type Event = { kind: string; actorId: string | null; from: string | null; to: string | null; at: string };

describe('ticket history', () => {
  let api: TestApi;

  beforeEach(async () => {
    api = await startApi();
  });

  afterEach(async () => {
    await api.close();
  });

  async function history(id: number): Promise<Event[]> {
    const res = await api.request('GET', `/api/tickets/${id}/activity`);
    assert.equal(res.status, 200);
    return res.body;
  }

  it('records who created a ticket and what they changed, in order', async () => {
    const created = await api.request('POST', '/api/tickets', validTicket, { 'X-User-Id': 'u2' });
    const id = created.body.id;
    api.clock.advance(60_000);
    await api.request('PATCH', `/api/tickets/${id}`, { status: 'in_progress', priority: 'high', assigneeId: 'u3' }, { 'X-User-Id': 'u3' });

    const events = await history(id);
    assert.deepEqual(
      events.map((e) => [e.kind, e.actorId, e.from, e.to]),
      [
        ['created', 'u2', null, null],
        ['status', 'u3', 'open', 'in_progress'],
        ['priority', 'u3', 'normal', 'high'],
        ['assignee', 'u3', null, 'u3'],
      ],
    );
    assert.equal(events[1].at, '2026-03-10T12:01:00.000Z');
  });

  it('records comments and logged time', async () => {
    const created = await api.request('POST', '/api/tickets', validTicket);
    const id = created.body.id;
    await api.request('POST', `/api/tickets/${id}/comments`, { body: 'Looking.' });
    await api.request('POST', `/api/tickets/${id}/time`, { duration: '25m', date: '2026-03-10' });
    assert.deepEqual(
      (await history(id)).map((e) => [e.kind, e.to]),
      [
        ['created', null],
        ['comment', '1'],
        ['time', '25'],
      ],
    );
  });

  it('records nothing for a save that changes nothing it tracks', async () => {
    const created = await api.request('POST', '/api/tickets', validTicket);
    await api.request('PATCH', `/api/tickets/${created.body.id}`, { description: 'More detail.' });
    assert.equal((await history(created.body.id)).length, 1);
  });

  it('does not name an actor it does not know', async () => {
    const created = await api.request('POST', '/api/tickets', validTicket, { 'X-User-Id': 'stranger' });
    assert.equal((await history(created.body.id))[0].actorId, null);
  });

  it('answers 404 for a ticket that does not exist', async () => {
    const res = await api.request('GET', '/api/tickets/77/activity');
    assert.equal(res.status, 404);
  });
});
