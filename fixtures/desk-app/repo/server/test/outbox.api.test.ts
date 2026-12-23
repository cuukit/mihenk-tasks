import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { startApi, validTicket, type TestApi } from './helpers.ts';

describe('emails to requesters', () => {
  let api: TestApi;
  let ticketId: number;

  beforeEach(async () => {
    api = await startApi();
    ticketId = (await api.request('POST', '/api/tickets', validTicket)).body.id;
  });

  afterEach(async () => {
    await api.close();
  });

  async function outbox() {
    return (await api.request('GET', `/api/outbox?ticketId=${ticketId}`)).body as Array<{ to: string; subject: string; body: string }>;
  }

  it('sends nothing when a ticket is created', async () => {
    assert.deepEqual(await outbox(), []);
  });

  it('emails every reply to the requester', async () => {
    await api.request('POST', `/api/tickets/${ticketId}/comments`, { body: 'Which monitor is it?' }, { 'X-User-Id': 'u3' });
    const [email] = await outbox();
    assert.equal(email.to, 'sam@acme.example');
    assert.equal(email.subject, `Re: [#${ticketId}] Monitor flickers`);
    assert.equal(email.body, 'Alan Turing wrote:\n\nWhich monitor is it?');
  });

  it('tells the requester when the ticket is resolved, with the latest reply', async () => {
    await api.request('POST', `/api/tickets/${ticketId}/comments`, { body: 'Replaced the cable.' }, { 'X-User-Id': 'u2' });
    await api.request('PATCH', `/api/tickets/${ticketId}`, { status: 'resolved' });
    const [resolved] = await outbox();
    assert.equal(resolved.subject, `Resolved: [#${ticketId}] Monitor flickers`);
    assert.match(resolved.body, /^Your ticket has been resolved\./);
    assert.match(resolved.body, /Latest reply from Grace Hopper:\n\nReplaced the cable\.$/);
  });

  it('does not repeat the resolution email for later edits', async () => {
    await api.request('PATCH', `/api/tickets/${ticketId}`, { status: 'resolved' });
    await api.request('PATCH', `/api/tickets/${ticketId}`, { title: 'Monitor flickered' });
    await api.request('PATCH', `/api/tickets/${ticketId}`, { status: 'closed' });
    assert.equal((await outbox()).length, 1);
  });

  it('lists the newest first across tickets', async () => {
    const other = (await api.request('POST', '/api/tickets', validTicket)).body.id;
    await api.request('POST', `/api/tickets/${ticketId}/comments`, { body: 'First' });
    await api.request('POST', `/api/tickets/${other}/comments`, { body: 'Second' });
    const all = await api.request('GET', '/api/outbox');
    assert.deepEqual(all.body.map((e: { body: string }) => e.body.split('\n\n')[1]), ['Second', 'First']);
  });
});
