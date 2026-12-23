import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { startApi, validTicket, type TestApi } from './helpers.ts';

describe('time tracking API', () => {
  let api: TestApi;
  let ticketId: number;

  beforeEach(async () => {
    api = await startApi();
    ticketId = (await api.request('POST', '/api/tickets', validTicket)).body.id;
  });

  afterEach(async () => {
    await api.close();
  });

  it('logs time as the acting user and adds it up', async () => {
    const first = await api.request('POST', `/api/tickets/${ticketId}/time`, { duration: '1h 15m', date: '2026-03-09', note: 'Swapped cable' }, { 'X-User-Id': 'u2' });
    assert.equal(first.status, 201);
    assert.deepEqual(
      { userId: first.body.userId, minutes: first.body.minutes, date: first.body.date, note: first.body.note },
      { userId: 'u2', minutes: 75, date: '2026-03-09', note: 'Swapped cable' },
    );
    await api.request('POST', `/api/tickets/${ticketId}/time`, { duration: '20m', date: '2026-03-08' });

    const res = await api.request('GET', `/api/tickets/${ticketId}/time`);
    assert.equal(res.body.totalMinutes, 95);
    assert.deepEqual(res.body.entries.map((e: { date: string }) => e.date), ['2026-03-08', '2026-03-09']);
  });

  it('explains what is wrong with an entry', async () => {
    const res = await api.request('POST', `/api/tickets/${ticketId}/time`, { duration: 'ages', date: '2026-13-01' });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.fields.duration, 'Enter the time spent like 1h 30m, 45m or 2h.');
    assert.equal(res.body.error.fields.date, 'Enter the date as YYYY-MM-DD.');
  });

  it('needs a known user', async () => {
    const res = await api.request('POST', `/api/tickets/${ticketId}/time`, { duration: '5m' }, { 'X-User-Id': '' });
    assert.equal(res.status, 401);
  });

  it('lets people remove only their own entries', async () => {
    const entry = await api.request('POST', `/api/tickets/${ticketId}/time`, { duration: '30m', date: '2026-03-10' }, { 'X-User-Id': 'u3' });
    const other = await api.request('DELETE', `/api/tickets/${ticketId}/time/${entry.body.id}`, undefined, { 'X-User-Id': 'u1' });
    assert.equal(other.status, 403);
    assert.equal(other.body.error.code, 'forbidden');

    const own = await api.request('DELETE', `/api/tickets/${ticketId}/time/${entry.body.id}`, undefined, { 'X-User-Id': 'u3' });
    assert.equal(own.status, 204);
    const res = await api.request('GET', `/api/tickets/${ticketId}/time`);
    assert.equal(res.body.totalMinutes, 0);
  });

  it('answers 404 for an entry of another ticket', async () => {
    const otherTicket = (await api.request('POST', '/api/tickets', validTicket)).body.id;
    const entry = await api.request('POST', `/api/tickets/${otherTicket}/time`, { duration: '30m', date: '2026-03-10' });
    const res = await api.request('DELETE', `/api/tickets/${ticketId}/time/${entry.body.id}`);
    assert.equal(res.status, 404);
  });
});
