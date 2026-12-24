// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { expect, useApp } from './app.mjs';

const app = useApp();
const as = (user) => ({ headers: { 'X-User-Id': user } });

async function create(title, requester = 'lena@acme.example') {
  const { body } = await app.request('POST', '/api/tickets', { body: { title, description: 'Nobody can connect.', requester, priority: 'normal' } });
  return body;
}
const comment = async (id, body, user = 'u1') => (await app.request('POST', `/api/tickets/${id}/comments`, { body: { body }, ...as(user) })).body;
const logTime = async (id, body, user = 'u1') => (await app.request('POST', `/api/tickets/${id}/time`, { body, ...as(user) })).body;
const merge = (id, into) => app.request('POST', `/api/tickets/${id}/merge`, { body: { into }, ...as('u1') });
const get = async (address) => (await app.request('GET', address)).body;
const openInSummary = async () => (await get('/api/summary')).open;

const field = (page) => page.getByLabel('Merge into ticket');
const button = (page, name) => page.getByRole('button', { name, exact: true });
/** What cannot be done is not offered, or cannot be pressed: either is right. */
const cannot = (page, name) =>
  expect(page.getByRole('button', { name, exact: true, disabled: false }).or(page.getByRole('link', { name, exact: true, disabled: false }))).toHaveCount(0);

test('a duplicate is merged from its page, and the work goes on on the kept ticket', async (t) => {
  const kept = await create('VPN is down');
  const duplicate = await create('No VPN since nine');
  await comment(duplicate.id, 'It says the gateway does not answer.', 'u2');
  await comment(kept.id, 'Looking into it.', 'u3');
  await comment(duplicate.id, 'Three more people called.', 'u4');
  await logTime(duplicate.id, { duration: '25m', date: '2025-03-14', note: 'Phone calls' }, 'u2');

  const page = await app.open(t, `/tickets/${duplicate.id}`);
  await field(page).fill(`#${kept.id}`);
  await button(page, 'Merge').click();
  await expect(page).toHaveURL(`${app.url}/tickets/${kept.id}`);
  await expect(page.getByRole('heading', { level: 1, name: 'VPN is down' })).toBeVisible();
  const main = page.getByRole('main');
  await expect(main).toContainText(/It says the gateway does not answer\..*Looking into it\..*Three more people called\./s);
  await expect(main).toContainText('Phone calls');
  await expect(main).toContainText(/Total: 25m/);
  await expect(page.getByRole('list', { name: 'History' })).toContainText(`Ada Lovelace merged #${duplicate.id} into this ticket`);

  await page.goto(`${app.url}/tickets/${duplicate.id}`);
  await expect(main).toContainText(`Merged into #${kept.id}`);
  await expect(page.getByRole('list', { name: 'History' })).toContainText(`Ada Lovelace merged the ticket into #${kept.id}`);
  await expect(main).toContainText('Closed');
  for (const name of ['Edit', 'Reopen', 'Merge', 'Post comment', 'Log time']) await cannot(page, name);
  await main.getByRole('link', { name: `#${kept.id}` }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'VPN is down' })).toBeVisible();
});

test('what moves stays as it was, and the kept ticket too', async () => {
  const kept = await create('Printer jams');
  const duplicate = await create('Printer is stuck');
  const written = [await comment(duplicate.id, 'first', 'u2'), await comment(kept.id, 'second', 'u3'), await comment(duplicate.id, 'third', 'u4')];
  const logged = await logTime(duplicate.id, { duration: '20m', date: '2025-04-03', note: 'New roller' }, 'u3');
  const before = await get(`/api/tickets/${kept.id}`);

  const reply = await merge(duplicate.id, kept.id);
  assert.equal(reply.status, 200, JSON.stringify(reply.body));
  assert.equal(reply.body.id, kept.id);
  const { updatedAt: _before, ...same } = before;
  const { updatedAt: _after, ...after } = await get(`/api/tickets/${kept.id}`);
  assert.deepEqual(after, same);
  assert.equal(after.mergedInto, null);

  const what = ({ body, authorId, createdAt }) => ({ body, authorId, createdAt });
  assert.deepEqual((await get(`/api/tickets/${kept.id}/comments`)).map(what), written.map(what));
  assert.deepEqual(await get(`/api/tickets/${duplicate.id}/comments`), []);
  const { entries } = await get(`/api/tickets/${kept.id}/time`);
  const spent = ({ userId, minutes, date, note }) => ({ userId, minutes, date, note });
  assert.deepEqual(entries.map(spent), [spent(logged)]);
  const billed = (await get('/api/reports/billing?month=2025-04')).rows;
  assert.deepEqual(billed.map((row) => [row.ticketId, row.billableMinutes]), [[kept.id, 30]]);
});

test('nothing can be done with a merged ticket, and it is out of the way', async () => {
  const kept = await create('Door reader offline');
  const duplicate = await create('Door reader offline again', 'omar@acme.example');
  const open = await openInSummary();
  assert.equal((await merge(duplicate.id, kept.id)).status, 200);
  assert.equal(await openInSummary(), open - 1);

  const now = await get(`/api/tickets/${duplicate.id}`);
  assert.deepEqual([now.status, now.mergedInto], ['closed', kept.id]);
  const listed = (await get('/api/tickets?q=Door%20reader')).items.map(({ id }) => id);
  assert.deepEqual(listed, [kept.id]);
  assert.equal((await get('/api/tickets?q=Door%20reader&status=closed')).total, 0);
  assert.equal((await get('/api/tickets/export.csv?q=Door%20reader')).trim().split('\r\n').length, 2);

  // the portal offers its requester what the API would refuse otherwise
  const { body: portal } = await app.request('GET', `/api/portal/tickets/${duplicate.id}`, { headers: { 'X-Requester-Email': 'omar@acme.example' } });
  assert.equal(portal.canReopen, false, JSON.stringify(portal));

  for (const [method, address, body, headers] of [
    ['PATCH', `/api/tickets/${duplicate.id}`, { status: 'open' }],
    ['PATCH', `/api/tickets/${duplicate.id}`, { title: 'Another title' }],
    ['POST', `/api/tickets/${duplicate.id}/comments`, { body: 'Hello?' }],
    ['POST', `/api/tickets/${duplicate.id}/time`, { duration: '5m' }],
    ['POST', `/api/tickets/${duplicate.id}/merge`, { into: kept.id }],
    ['POST', `/api/portal/tickets/${duplicate.id}/reopen`, undefined, { 'X-Requester-Email': 'omar@acme.example' }],
  ]) {
    const reply = await app.request(method, address, { body, headers: { 'X-User-Id': 'u1', ...headers } });
    assert.deepEqual([method, address, reply.status, reply.body.error?.code], [method, address, 409, 'invalid_transition']);
  }
  assert.deepEqual(await get(`/api/tickets/${duplicate.id}`), now);
});

test('its requester gets one email, and nobody gets an old comment again', async () => {
  const kept = await create('Projector dark', 'eva@acme.example');
  const duplicate = await create('No picture in room B', 'tom@acme.example');
  await comment(duplicate.id, 'Changed the lamp.');
  const before = (await get('/api/outbox')).length;
  await merge(duplicate.id, kept.id);
  const outbox = await get('/api/outbox');
  assert.equal(outbox.length, before + 1);
  const [email] = outbox.filter(({ subject }) => subject.startsWith('Merged:'));
  assert.deepEqual([email.to, email.subject], ['tom@acme.example', `Merged: [#${duplicate.id}] No picture in room B`]);
  assert.match(email.body, new RegExp(`#${kept.id}\\b`));
});

test('a ticket that cannot be kept is refused at the field', async (t) => {
  const kept = await create('Scanner offline');
  const gone = await create('Scanner broken');
  const duplicate = await create('Scanner does nothing');
  await merge(gone.id, kept.id);
  const page = await app.open(t, `/tickets/${duplicate.id}`);
  for (const into of [duplicate.id, 99999, gone.id]) {
    await page.reload();
    await field(page).fill(String(into));
    await button(page, 'Merge').click();
    await expect(field(page)).toHaveAttribute('aria-invalid', 'true');
    const reply = await merge(duplicate.id, into);
    assert.equal(reply.status, 400, `${into}: ${JSON.stringify(reply.body)}`);
  }
  assert.equal((await get(`/api/tickets/${duplicate.id}`)).mergedInto, null);
  await field(page).fill(String(kept.id));
  await button(page, 'Merge').click();
  await expect(page.getByRole('heading', { level: 1, name: 'Scanner offline' })).toBeVisible();
});
