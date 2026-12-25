// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { expect, useApp } from './app.mjs';

// A quick connection: a hundred tickets may be changed one after the other, and how long that takes is not asked here.
const app = useApp({ env: { DESK_API_DELAY_MS: '20' } });

const get = async (address) => (await app.request('GET', address)).body;
const send = async (method, address, body, user = 'u1') => {
  const reply = await app.request(method, address, { body, headers: { 'X-User-Id': user } });
  assert.ok(reply.status < 300, JSON.stringify(reply.body));
  return reply.body;
};
const newTicket = (title, more = {}) => send('POST', '/api/tickets', { title, description: 'As the title says.', requester: 'sam@acme.example', priority: 'normal', ...more });
const newTickets = (count, word, more) => Promise.all(Array.from({ length: count }, (_, i) => newTicket(`${word} ${String(i + 1).padStart(3, '0')}`, more)));
const ticket = (id) => get(`/api/tickets/${id}`);

/** What the desk has of a ticket: its comments, the emails about it, the lines of its history after the first. */
async function kept(id) {
  const [comments, emails, history] = await Promise.all([`/api/tickets/${id}/comments`, `/api/outbox?ticketId=${id}`, `/api/tickets/${id}/activity`].map(get));
  return {
    comments: comments.map(({ authorId, body }) => [authorId, body]),
    emails: emails.map(({ to, subject, body }) => [to, subject.replace(`[#${id}]`, '[#]'), body]).sort(),
    history: history.slice(1).map(({ actorId, kind, from, to }) => [kind, actorId, from, kind === 'comment' ? '' : to]),
  };
}

const row = (page, title) => page.getByRole('table', { name: 'Tickets' }).getByRole('row').filter({ has: page.getByRole('link', { name: title, exact: true }) });
const box = (page, title) => row(page, title).getByRole('checkbox');
const headingBox = (page) => page.getByRole('table', { name: 'Tickets' }).getByRole('row').first().getByRole('checkbox');
const button = (page, name) => page.getByRole('button', { name, exact: true });
const paging = (page) => page.getByRole('navigation', { name: 'Pagination' });
const says = (page, text) => expect(page.getByRole('main')).toContainText(new RegExp(`(^|\\D)${text}`));
const nothingSelected = (page) => expect(page.getByRole('main')).not.toContainText(/[1-9]\d* tickets? selected/);
const filled = (page, name) => page.getByRole('main').getByLabel(name, { exact: true });

/** Chooses from a list, or types where the label is typed. */
async function fill(page, name, value) {
  const field = page.getByRole('combobox', { name, exact: true }).or(page.getByRole('textbox', { name, exact: true }));
  if (await field.evaluate((element) => element.tagName === 'SELECT')) await field.selectOption({ label: value });
  else await field.fill(value);
}

/** Looks for `text` on the Tickets page and waits for the list of what there is. */
async function search(page, text, count) {
  await page.getByRole('searchbox', { name: 'Search', exact: true }).fill(text);
  await button(page, 'Search').click();
  await expect(paging(page)).toContainText(`· ${count} ticket`);
}

async function openList(t, text, count) {
  const page = await app.open(t, '/tickets');
  await expect(page.getByRole('table', { name: 'Tickets' })).toBeVisible();
  await search(page, text, count);
  return page;
}

/** The smallest piece of the page that names the ticket and says why it was not changed. */
const refusal = (page, { id, title }, reason) =>
  page.getByRole('main').locator('*').filter({ hasText: new RegExp(`#${id}(?!\\d)`) }).filter({ hasText: title }).filter({ hasText: reason }).last();

/**
 * What the connection does from now on. 'never sent': nothing gets through. 'answer lost': the first change the page
 * sends still arrives, but its answer does not, and from then on nothing gets through but further changes, which lose
 * their answers too. `dropped` counts what the page asked for in vain.
 */
async function connection(page) {
  let fault = null;
  let broken = false;
  let dropped = 0;
  await page.route(/\/api\//, async (route) => {
    const now = fault;
    const changes = !['GET', 'HEAD'].includes(route.request().method());
    if (now === null || (now === 'answer lost' && !changes && !broken)) return route.continue();
    if (now === 'answer lost' && changes) {
      broken = true;
      await route.fetch();
    }
    dropped += 1;
    return route.abort('connectionreset');
  });
  return {
    breaks: (how) => (fault = how),
    works: () => (fault = null),
    get dropped() {
      return dropped;
    },
  };
}

test('tickets are taken one by one or by the page, and the pages keep them', async (t) => {
  await newTickets(24, 'Docking station');
  const page = await openList(t, 'docking station', 24);
  const title = await page.getByRole('table', { name: 'Tickets' }).getByRole('link').first().textContent();
  await box(page, title).check();
  await says(page, '1 tickets? selected');

  await button(page, 'Next page').click();
  await expect(paging(page)).toContainText('Page 2 of 2');
  await headingBox(page).click();
  await says(page, '5 tickets selected');
  await headingBox(page).click();
  await says(page, '1 tickets? selected');

  await button(page, 'Previous page').click();
  await expect(box(page, title)).toBeChecked();
  await button(page, 'Clear selection').click();
  await nothingSelected(page);
  await expect(box(page, title)).not.toBeChecked();
});

test('tickets from several searches are changed together', async (t) => {
  const [first, second, third, left] = [
    await newTicket('Kettle in the kitchen trips the fuse', { labels: ['hardware'] }),
    await newTicket('Toaster in the kitchen trips the fuse', { priority: 'high' }),
    await newTicket('Fridge light stays on'),
    await newTicket('Kettle in the lobby leaks'),
  ];
  const page = await openList(t, 'kettle in', 2);
  await box(page, first.title).check();
  await search(page, 'trips the fuse', 2);
  await page.getByRole('combobox', { name: 'Priority', exact: true }).selectOption('High');
  await expect(paging(page)).toContainText('· 1 ticket');
  await box(page, second.title).check();
  await page.getByRole('combobox', { name: 'Priority', exact: true }).selectOption('Any priority');
  await search(page, 'fridge light', 1);
  await box(page, third.title).check();
  await page.getByRole('combobox', { name: 'Sort by', exact: true }).selectOption('Oldest first');
  await says(page, '3 tickets selected');

  await fill(page, 'New assignee', 'Grace Hopper');
  await fill(page, 'Add label', 'kitchen');
  await button(page, 'Change tickets').click();

  await says(page, '3 tickets changed');
  await nothingSelected(page);
  await expect(row(page, third.title)).toContainText('Grace Hopper');
  await expect(row(page, third.title)).toContainText('kitchen');
  const now = await Promise.all([first, second, third, left].map(({ id }) => ticket(id)));
  assert.deepEqual(now.map(({ assigneeId }) => assigneeId), ['u2', 'u2', 'u2', null]);
  assert.deepEqual(now.map(({ labels }) => labels), [['hardware', 'kitchen'], ['kitchen'], ['kitchen'], []]);
  assert.deepEqual(now.map(({ status, priority }) => [status, priority]), [['open', 'normal'], ['open', 'high'], ['open', 'normal'], ['open', 'normal']]);
});

test('all that the search and the filters leave can be taken', async (t) => {
  await newTickets(104, 'Outage');
  const other = await newTicket('Outage 105, but urgent', { priority: 'urgent' });
  const { open } = await get('/api/summary');
  const page = await openList(t, 'outage', 105);
  await page.getByRole('combobox', { name: 'Priority', exact: true }).selectOption('Normal');
  await expect(paging(page)).toContainText('· 104 tickets');
  await button(page, 'Select all 104 tickets').click();
  await says(page, '104 tickets selected');
  await fill(page, 'New status', 'Resolved');
  await button(page, 'Change tickets').click();

  // A hundred tickets one after the other take their time.
  await expect(page.getByRole('main')).toContainText('104 tickets changed', { timeout: 40_000 });
  assert.equal((await get('/api/tickets?q=outage&status=resolved')).total, 104);
  assert.equal((await ticket(other.id)).status, 'open');
  assert.equal((await get('/api/summary')).open, open - 104);
});

test('every ticket is as if it had been changed by hand', async (t) => {
  const more = { labels: ['network', 'vpn'], assigneeId: 'u3' };
  const [byHand, ...many] = await newTickets(3, 'Tunnel', more);
  await send('POST', `/api/tickets/${many[1].id}/comments`, { body: 'We are looking into it.' }, 'u3');
  await send('POST', `/api/tickets/${byHand.id}/comments`, { body: 'The VPN works again.' });
  await send('PATCH', `/api/tickets/${byHand.id}`, { status: 'resolved', assigneeId: 'u1', labels: ['network', 'outage'] });

  const page = await openList(t, 'tunnel', 3);
  for (const { title } of many) await box(page, title).check();
  await fill(page, 'New assignee', 'Ada Lovelace');
  await fill(page, 'New status', 'Resolved');
  await fill(page, 'Add label', 'outage');
  await fill(page, 'Remove label', 'vpn');
  await fill(page, 'Comment', 'The VPN works again.');
  await button(page, 'Change tickets').click();
  await says(page, '2 tickets changed');

  const inAnyOrder = ({ comments, emails, history }) => ({ comments, emails, history: history.map(String).sort() });
  const expected = JSON.parse(JSON.stringify(inAnyOrder(await kept(byHand.id))).replaceAll('Tunnel 001', 'Tunnel'));
  assert.deepEqual([expected.comments.length, expected.emails.length, expected.history.length], [1, 2, 4]);
  const first = await kept(many[0].id);
  assert.deepEqual(JSON.parse(JSON.stringify(inAnyOrder(first)).replaceAll(many[0].title, 'Tunnel')), expected);
  assert.equal(first.history[0][0], 'comment', 'the comment comes first');
  const resolved = (await kept(many[1].id)).emails.find(([, subject]) => subject.startsWith('Resolved'));
  assert.match(resolved[2], /The VPN works again\.$/);
  for (const { id } of many) assert.deepEqual((await ticket(id)).labels, ['network', 'outage']);
});

test('a ticket that cannot go there stays as it was, and the others go through', async (t) => {
  const [possible, resolved, closed] = await newTickets(3, 'Projector lamp');
  await send('PATCH', `/api/tickets/${resolved.id}`, { status: 'resolved' });
  await send('PATCH', `/api/tickets/${closed.id}`, { status: 'closed' });
  const before = await Promise.all([resolved, closed].map(async ({ id }) => [await ticket(id), await kept(id)]));

  const page = await openList(t, 'projector lamp', 3);
  await headingBox(page).click();
  await fill(page, 'New assignee', 'Alan Turing');
  await fill(page, 'New status', 'In progress');
  await fill(page, 'Comment', 'New lamps come on Friday.');
  await button(page, 'Change tickets').click();

  await says(page, '1 tickets? changed');
  for (const [one, other, was] of [[resolved, closed, 'resolved'], [closed, resolved, 'closed']]) {
    const said = refusal(page, one, `A ticket that is ${was} cannot be moved to in progress.`);
    await expect(said).toBeVisible();
    await expect(said).not.toContainText(other.title);
    await expect(box(page, one.title)).toBeChecked();
  }
  await says(page, '2 tickets selected');
  await expect(box(page, possible.title)).not.toBeChecked();

  assert.deepEqual(await Promise.all([resolved, closed].map(async ({ id }) => [await ticket(id), await kept(id)])), before);
  const { status, assigneeId } = await ticket(possible.id);
  assert.deepEqual([status, assigneeId], ['in_progress', 'u3']);
  assert.deepEqual((await kept(possible.id)).comments, [['u1', 'New lamps come on Friday.']]);
});

test('a sixth label is refused with its reason', async (t) => {
  const full = await newTicket('Badge camera one', { labels: ['a1', 'a2', 'a3', 'a4', 'a5'] });
  const roomy = await newTicket('Badge camera two', { labels: ['a1'] });
  const page = await openList(t, 'badge camera', 2);
  await headingBox(page).click();
  await fill(page, 'Add label', 'reception');
  await fill(page, 'Comment', 'Reception has a spare one.');
  await button(page, 'Change tickets').click();

  await says(page, '1 tickets? changed');
  await expect(refusal(page, full, /\b(5|five) labels/i)).toBeVisible();
  assert.deepEqual((await ticket(full.id)).labels, ['a1', 'a2', 'a3', 'a4', 'a5']);
  assert.deepEqual((await kept(full.id)).comments, []);
  assert.deepEqual((await ticket(roomy.id)).labels, ['a1', 'reception']);
});

test('what a colleague changed meanwhile stays', async (t) => {
  const [one, two] = await newTickets(2, 'Headset', { labels: ['phones', 'spare'] });
  const page = await openList(t, 'headset', 2);
  await headingBox(page).click();
  await says(page, '2 tickets selected');
  await send('PATCH', `/api/tickets/${one.id}`, { labels: ['phones', 'spare', 'board-meeting'], assigneeId: 'u4', priority: 'urgent' }, 'u2');
  await send('PATCH', `/api/tickets/${two.id}`, { title: 'Headset for Zoe' }, 'u2');

  await fill(page, 'New status', 'In progress');
  await fill(page, 'Add label', 'ordered');
  await fill(page, 'Remove label', 'spare');
  await button(page, 'Change tickets').click();

  await says(page, '2 tickets changed');
  const now = await ticket(one.id);
  assert.deepEqual([now.labels.toSorted(), now.assigneeId, now.priority, now.status], [['board-meeting', 'ordered', 'phones'], 'u4', 'urgent', 'in_progress']);
  await expect(row(page, 'Headset for Zoe')).toContainText('In progress');
});

test('the list keeps its filters, and nobody is left on a page that is gone', async (t) => {
  await newTickets(21, 'Window blind');
  const page = await openList(t, 'window blind', 21);
  await page.getByRole('combobox', { name: 'Status', exact: true }).selectOption('Open');
  await button(page, 'Next page').click();
  await expect(paging(page)).toContainText('Page 2 of 2 · 21 tickets');
  await headingBox(page).click();
  await says(page, '1 tickets? selected');
  await fill(page, 'New status', 'Closed');
  await button(page, 'Change tickets').click();

  await says(page, '1 tickets? changed');
  await expect(paging(page)).toContainText('Page 1 of 1 · 20 tickets');
  await expect(page.getByRole('table', { name: 'Tickets' }).getByRole('row')).toHaveCount(21);
  await expect(page.getByRole('searchbox', { name: 'Search', exact: true })).toHaveValue('window blind');
});

for (const how of ['answer lost', 'never sent']) {
  test(`pressing again after an error does nothing twice (${how})`, async (t) => {
    const word = how === 'answer lost' ? 'Socket' : 'Heater';
    const [one, two, closed] = await newTickets(3, word);
    await send('PATCH', `/api/tickets/${closed.id}`, { status: 'closed' });
    const page = await openList(t, word, 3);
    await headingBox(page).click();
    await fill(page, 'New status', 'Resolved');
    await fill(page, 'Comment', 'The electrician was here.');
    const line = await connection(page);
    line.breaks(how);
    for (const _press of [1, 2]) {
      const before = line.dropped;
      await button(page, 'Change tickets').click();
      await expect.poll(() => line.dropped).toBeGreaterThan(before);
      await expect(page.getByText('Could not reach the server.').first()).toBeVisible();
      await expect(button(page, 'Change tickets')).toBeEnabled();
    }
    await says(page, '3 tickets selected');
    await expect(filled(page, 'Comment')).toHaveValue('The electrician was here.');
    line.works();
    await button(page, 'Change tickets').click();

    await says(page, '1 tickets? selected');
    await expect(refusal(page, closed, 'A ticket that is closed cannot be moved to resolved.')).toBeVisible();
    for (const { id, title } of [one, two]) {
      const { comments, emails, history } = await kept(id);
      assert.deepEqual(comments, [['u1', 'The electrician was here.']]);
      assert.deepEqual(emails.map(([, subject]) => subject), [`Re: [#] ${title}`, `Resolved: [#] ${title}`]);
      assert.deepEqual(history.map(([kind]) => kind), ['comment', 'status']);
    }
    assert.deepEqual((await kept(closed.id)).comments, []);
  });
}

test('a double click is one change', async (t) => {
  const many = await newTickets(2, 'Ceiling fan');
  const page = await openList(t, 'ceiling fan', 2);
  await headingBox(page).click();
  await fill(page, 'Comment', 'It is on order.');
  let open = 0;
  page.on('request', (request) => (open += request.method() === 'GET' ? 0 : 1));
  for (const over of ['requestfinished', 'requestfailed']) page.on(over, (request) => (open -= request.method() === 'GET' ? 0 : 1));
  await button(page, 'Change tickets').dblclick();

  await nothingSelected(page);
  await expect.poll(() => open).toBe(0);
  for (const { id } of many) {
    const { comments, emails } = await kept(id);
    assert.deepEqual([comments.length, emails.length], [1, 1]);
  }
});
