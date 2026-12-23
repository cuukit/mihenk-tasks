import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { startApi, validTicket, type TestApi } from './helpers.ts';

describe('comments API', () => {
  let api: TestApi;
  let ticketId: number;

  before(async () => {
    api = await startApi();
    const created = await api.request('POST', '/api/tickets', validTicket);
    ticketId = created.body.id;
  });

  after(async () => {
    await api.close();
  });

  it('adds a comment as the acting user', async () => {
    const res = await api.request('POST', `/api/tickets/${ticketId}/comments`, { body: '  On it.  ' }, { 'X-User-Id': 'u3' });
    assert.equal(res.status, 201);
    assert.equal(res.body.authorId, 'u3');
    assert.equal(res.body.body, 'On it.');
  });

  it('lists comments oldest first', async () => {
    api.clock.advance(1000);
    await api.request('POST', `/api/tickets/${ticketId}/comments`, { body: 'Second' });
    const res = await api.request('GET', `/api/tickets/${ticketId}/comments`);
    assert.deepEqual(res.body.map((c: { body: string }) => c.body), ['On it.', 'Second']);
  });

  it('needs a known user', async () => {
    const res = await api.request('POST', `/api/tickets/${ticketId}/comments`, { body: 'Hi' }, { 'X-User-Id': '' });
    assert.equal(res.status, 401);
    assert.equal(res.body.error.code, 'unauthenticated');
  });

  it('rejects an empty comment', async () => {
    const res = await api.request('POST', `/api/tickets/${ticketId}/comments`, { body: '   ' });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.fields.body, 'Comment cannot be empty.');
  });

  it('returns 404 for comments on a missing ticket', async () => {
    const res = await api.request('GET', '/api/tickets/404/comments');
    assert.equal(res.status, 404);
  });
});
