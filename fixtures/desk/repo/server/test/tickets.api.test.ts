import assert from 'node:assert/strict';
import { after, afterEach, before, beforeEach, describe, it } from 'node:test';
import { startApi, validTicket, type TestApi } from './helpers.ts';

describe('tickets API', () => {
  let api: TestApi;

  beforeEach(async () => {
    api = await startApi();
  });

  afterEach(async () => {
    await api.close();
  });

  it('creates a ticket with defaults and an SLA target', async () => {
    const res = await api.request('POST', '/api/tickets', { ...validTicket, priority: 'high' });
    assert.equal(res.status, 201);
    assert.equal(res.body.id, 1);
    assert.equal(res.body.status, 'open');
    assert.deepEqual(res.body.labels, []);
    assert.equal(res.body.createdAt, '2026-03-10T12:00:00.000Z');
    assert.equal(res.body.slaDueAt, '2026-03-10T20:00:00.000Z');
    assert.equal(res.body.resolvedAt, null);
  });

  it('rejects an invalid ticket with field messages', async () => {
    const res = await api.request('POST', '/api/tickets', { title: 'x', priority: 'soon' });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'validation_failed');
    assert.equal(res.body.error.fields.title, 'Title must be between 3 and 120 characters.');
    assert.equal(res.body.error.fields.description, 'Description is required.');
    assert.equal(res.body.error.fields.requester, 'Requester must be an email address.');
    assert.equal(res.body.error.fields.priority, 'Choose a priority.');
  });

  it('rejects malformed JSON', async () => {
    const res = await api.request('POST', '/api/tickets', '{"title":');
    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, 'bad_request');
  });

  it('returns 404 for a ticket that does not exist', async () => {
    const res = await api.request('GET', '/api/tickets/999');
    assert.equal(res.status, 404);
    assert.equal(res.body.error.code, 'not_found');
  });

  it('returns 404 for a non-numeric id', async () => {
    const res = await api.request('GET', '/api/tickets/abc');
    assert.equal(res.status, 404);
  });

  it('updates fields and keeps the SLA target when the priority changes', async () => {
    const created = await api.request('POST', '/api/tickets', validTicket);
    api.clock.advance(60_000);
    const res = await api.request('PATCH', `/api/tickets/${created.body.id}`, {
      title: 'Monitor flickers badly',
      priority: 'urgent',
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.title, 'Monitor flickers badly');
    assert.equal(res.body.priority, 'urgent');
    assert.equal(res.body.slaDueAt, created.body.slaDueAt);
    assert.equal(res.body.updatedAt, '2026-03-10T12:01:00.000Z');
  });

  it('records when a ticket is resolved and clears it when reopened', async () => {
    const created = await api.request('POST', '/api/tickets', validTicket);
    const id = created.body.id;
    const resolved = await api.request('PATCH', `/api/tickets/${id}`, { status: 'resolved' });
    assert.equal(resolved.body.resolvedAt, '2026-03-10T12:00:00.000Z');
    const reopened = await api.request('PATCH', `/api/tickets/${id}`, { status: 'open' });
    assert.equal(reopened.body.resolvedAt, null);
  });

  it('reopens a closed ticket and clears its resolution time', async () => {
    const created = await api.request('POST', '/api/tickets', validTicket);
    const id = created.body.id;
    await api.request('PATCH', `/api/tickets/${id}`, { status: 'closed' });
    api.clock.advance(60_000);
    const res = await api.request('PATCH', `/api/tickets/${id}`, { status: 'open' });
    assert.equal(res.status, 200);
    assert.equal(res.body.status, 'open');
    assert.equal(res.body.resolvedAt, null);
    assert.equal(res.body.slaDueAt, created.body.slaDueAt);
  });

  it('assigns, reassigns and unassigns a ticket', async () => {
    const created = await api.request('POST', '/api/tickets', { ...validTicket, assigneeId: 'u2' });
    assert.equal(created.status, 201);
    assert.equal(created.body.assigneeId, 'u2');
    const id = created.body.id;
    const moved = await api.request('PATCH', `/api/tickets/${id}`, { assigneeId: 'u3' });
    assert.equal(moved.body.assigneeId, 'u3');
    const untouched = await api.request('PATCH', `/api/tickets/${id}`, { title: 'Monitor flickers at night' });
    assert.equal(untouched.body.assigneeId, 'u3');
    const cleared = await api.request('PATCH', `/api/tickets/${id}`, { assigneeId: null });
    assert.equal(cleared.body.assigneeId, null);
  });

  it('refuses an assignee who is not on the team', async () => {
    const res = await api.request('POST', '/api/tickets', { ...validTicket, assigneeId: 'u99' });
    assert.equal(res.status, 400);
    assert.equal(res.body.error.fields.assigneeId, 'Unknown user.');
  });

  it('refuses a status change the workflow does not allow', async () => {
    const created = await api.request('POST', '/api/tickets', validTicket);
    const id = created.body.id;
    await api.request('PATCH', `/api/tickets/${id}`, { status: 'closed' });
    const res = await api.request('PATCH', `/api/tickets/${id}`, { status: 'in_progress' });
    assert.equal(res.status, 409);
    assert.equal(res.body.error.code, 'invalid_transition');
  });

  it('trims labels and drops repeats', async () => {
    const res = await api.request('POST', '/api/tickets', { ...validTicket, labels: [' vpn', 'vpn', 'network '] });
    assert.equal(res.status, 201);
    assert.deepEqual(res.body.labels, ['vpn', 'network']);
  });
});

describe('ticket list', () => {
  let api: TestApi;

  before(async () => {
    api = await startApi({ seed: true });
  });

  after(async () => {
    await api.close();
  });

  it('pages the seeded tickets, newest first', async () => {
    const first = await api.request('GET', '/api/tickets?pageSize=5');
    assert.equal(first.status, 200);
    assert.equal(first.body.total, 24);
    assert.equal(first.body.items.length, 5);
    assert.equal(first.body.items[0].title, 'Printer on the 3rd floor prints blank pages');
    assert.equal(first.body.items[0].description, undefined);

    const last = await api.request('GET', '/api/tickets?pageSize=5&page=5');
    assert.equal(last.body.items.length, 4);
  });

  it('filters by status, priority, label and text', async () => {
    const res = await api.request('GET', '/api/tickets?status=open&priority=urgent');
    assert.deepEqual(
      res.body.items.map((t: { title: string }) => t.title),
      ['Two-factor codes rejected on new phone'],
    );
    const byLabel = await api.request('GET', '/api/tickets?label=backups');
    assert.equal(byLabel.body.total, 1);
    const byText = await api.request('GET', '/api/tickets?q=printer');
    assert.equal(byText.body.total, 2);
  });

  it('filters by assignee, and by nobody', async () => {
    const grace = await api.request('GET', '/api/tickets?assignee=u2&pageSize=100');
    assert.deepEqual(
      grace.body.items.map((t: { title: string }) => t.title),
      [
        'Printer on the 3rd floor prints blank pages',
        'Calendar invites arrive an hour late',
        'Projector in the lobby shows no signal',
        'Request access to the analytics dashboard',
      ],
    );
    const nobody = await api.request('GET', '/api/tickets?assignee=none&pageSize=100');
    assert.equal(nobody.body.total, 5);
    assert.ok(nobody.body.items.every((t: { assigneeId: string | null }) => t.assigneeId === null));
    const former = await api.request('GET', '/api/tickets?assignee=u5');
    assert.deepEqual(former.body.items.map((t: { title: string }) => t.title), ['Keyboard missing keys after spill']);
  });

  it('sorts by SLA target', async () => {
    const res = await api.request('GET', '/api/tickets?sort=sla&pageSize=100');
    const dues = res.body.items.map((t: { slaDueAt: string }) => t.slaDueAt);
    assert.deepEqual(dues, [...dues].sort());
  });

  it('rejects unknown filters values', async () => {
    const res = await api.request('GET', '/api/tickets?sort=random&pageSize=500');
    assert.equal(res.status, 400);
    assert.equal(res.body.error.fields.sort, 'Unknown sort order.');
    assert.equal(res.body.error.fields.pageSize, 'Page size must be between 1 and 100.');
  });

  it('lists the users and the labels in use', async () => {
    const users = await api.request('GET', '/api/users');
    assert.deepEqual(
      users.body.map((u: { name: string }) => u.name),
      ['Ada Lovelace', 'Alan Turing', 'Grace Hopper', 'Katherine Johnson', 'Margaret Hamilton'],
    );
    assert.equal(users.body.find((u: { id: string }) => u.id === 'u5').active, false);
    const labels = await api.request('GET', '/api/labels');
    assert.ok(labels.body.includes('vpn'));
  });
});
