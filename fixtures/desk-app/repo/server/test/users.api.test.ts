import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { startApi, validTicket, type TestApi } from './helpers.ts';

describe('team API', () => {
  let api: TestApi;

  beforeEach(async () => {
    api = await startApi();
  });

  afterEach(async () => {
    await api.close();
  });

  it('lists the team by name, everyone active at first', async () => {
    const res = await api.request('GET', '/api/users');
    assert.deepEqual(
      res.body.map((u: { id: string; active: boolean }) => [u.id, u.active]),
      [
        ['u1', true],
        ['u3', true],
        ['u2', true],
        ['u4', true],
      ],
    );
  });

  it('deactivates and reactivates someone', async () => {
    const off = await api.request('PATCH', '/api/users/u4', { active: false });
    assert.equal(off.status, 200);
    assert.equal(off.body.active, false);
    const listed = await api.request('GET', '/api/users');
    assert.equal(listed.body.find((u: { id: string }) => u.id === 'u4').active, false);
    const on = await api.request('PATCH', '/api/users/u4', { active: true });
    assert.equal(on.body.active, true);
  });

  it('refuses a value that is not a boolean, and an unknown person', async () => {
    const bad = await api.request('PATCH', '/api/users/u4', { active: 'no' });
    assert.equal(bad.status, 400);
    assert.equal(bad.body.error.fields.active, 'Active must be true or false.');
    const missing = await api.request('PATCH', '/api/users/u42', { active: false });
    assert.equal(missing.status, 404);
  });

  it('does not let anyone give a ticket to someone who left', async () => {
    await api.request('PATCH', '/api/users/u4', { active: false });
    const create = await api.request('POST', '/api/tickets', { ...validTicket, assigneeId: 'u4' });
    assert.equal(create.status, 400);
    assert.equal(create.body.error.fields.assigneeId, 'This person is no longer active and cannot be given tickets.');

    const ticket = await api.request('POST', '/api/tickets', { ...validTicket, assigneeId: 'u1' });
    const reassign = await api.request('PATCH', `/api/tickets/${ticket.body.id}`, { assigneeId: 'u4' });
    assert.equal(reassign.status, 400);
    assert.equal(reassign.body.error.fields.assigneeId, 'This person is no longer active and cannot be given tickets.');
    const stored = await api.request('GET', `/api/tickets/${ticket.body.id}`);
    assert.equal(stored.body.assigneeId, 'u1');
  });

  it('keeps a person who left on the tickets they had', async () => {
    const ticket = await api.request('POST', '/api/tickets', { ...validTicket, assigneeId: 'u4' });
    await api.request('PATCH', '/api/users/u4', { active: false });
    const stored = await api.request('GET', `/api/tickets/${ticket.body.id}`);
    assert.equal(stored.body.assigneeId, 'u4');
    const filtered = await api.request('GET', '/api/tickets?assignee=u4');
    assert.equal(filtered.body.total, 1);
  });
});
