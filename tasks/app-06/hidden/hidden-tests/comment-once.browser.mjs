// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { expect, useApp } from './app.mjs';

const app = useApp();

const box = (page) => page.getByLabel('Comment', { exact: true });
const post = (page) => page.getByRole('button', { name: 'Post comment' });
const lostConnection = (page) => page.getByText('Could not reach the server.').first();
const shown = (page, text) => page.getByRole('list', { name: 'Comments' }).getByText(text, { exact: true });

/** A ticket of its own for each test, so that what is counted on it is this test's. */
async function newTicket() {
  const ticket = await app.request('POST', '/api/tickets', {
    body: { title: 'Badge does not open the side door', description: 'Since Monday.', requester: 'door@acme.example', priority: 'normal' },
    headers: { 'X-User-Id': 'u1' },
  });
  assert.equal(ticket.status, 201);
  return ticket.body.id;
}

/** What the desk has of a ticket: the comments, the emails about them, the lines in its history. */
async function kept(id) {
  const [comments, outbox, history] = await Promise.all(
    [`/api/tickets/${id}/comments`, `/api/outbox?ticketId=${id}`, `/api/tickets/${id}/activity`].map((path) => app.request('GET', path)),
  );
  return {
    comments: comments.body.map((comment) => comment.body),
    emails: outbox.body.length,
    history: history.body.filter((event) => event.kind === 'comment').length,
  };
}

const once = (...texts) => ({ comments: texts, emails: texts.length, history: texts.length });

/**
 * What the connection does from now on: 'answer lost' brings what the page
 * sends to the server and drops the answer, 'never sent' drops it on the way,
 * and either way nothing can be read meanwhile. 'no answer' brings it to the
 * server and then nothing comes back, not even an error.
 */
async function connection(page) {
  let fault = null;
  let dropped = 0;
  await page.route(/\/api\//, async (route) => {
    const now = fault;
    const reads = ['GET', 'HEAD'].includes(route.request().method());
    if (now === null || (reads && now === 'no answer')) return route.continue();
    if (!reads && now !== 'never sent') await route.fetch();
    dropped += 1;
    return now === 'no answer' ? undefined : route.abort('connectionreset');
  });
  return {
    breaks: (how) => (fault = how),
    works: () => (fault = null),
    /** How many requests got lost so far. */
    get dropped() {
      return dropped;
    },
  };
}

async function openTicket(t, id) {
  const page = await app.open(t, `/tickets/${id}`);
  await expect(post(page)).toBeVisible();
  return page;
}

/** Presses the button on a broken connection. The error of an earlier press may still be there, so the loss itself is waited for. */
async function pressAndLose(page, line) {
  const before = line.dropped;
  await post(page).click();
  await expect.poll(() => line.dropped).toBeGreaterThan(before);
  await expect(lostConnection(page)).toBeVisible();
}

/** Presses the button again, unless the page has found out by itself that the comment arrived, or sent it again, and emptied the box. */
async function pressAgain(page) {
  if ((await box(page).inputValue()) !== '') await post(page).click();
}

/**
 * A person takes longer than this to reload, and the app may take a moment to put the text away. By the page's own
 * clock: on a slow machine the app's timers run late, and this one with them.
 */
const aMoment = (page) => page.evaluate(() => new Promise((done) => setTimeout(done, 1000)));

/** What is in the box once the page has come to rest: five looks in a row, 200 ms apart, that see the same. */
async function textAtRest(page) {
  const seen = [];
  await expect(async () => {
    seen.push(await box(page).inputValue());
    const last = seen.slice(-5);
    assert.ok(last.length === 5 && last.every((one) => one === last[0]), 'the box is still changing');
  }).toPass({ timeout: 10_000, intervals: [200] });
  return seen.at(-1);
}

test('a comment whose answer got lost is there once after pressing again', async (t) => {
  const id = await newTicket();
  const page = await openTicket(t, id);
  const line = await connection(page);
  line.breaks('answer lost');
  await box(page).fill('A technician comes on Thursday.');
  await pressAndLose(page, line);
  await expect(box(page)).toHaveValue('A technician comes on Thursday.');
  await pressAndLose(page, line);
  line.works();

  await pressAgain(page);

  await expect(box(page)).toHaveValue('');
  await expect(shown(page, 'A technician comes on Thursday.')).toHaveCount(1);
  assert.deepEqual(await kept(id), once('A technician comes on Thursday.'));
});

test('a comment that never arrived is posted by pressing again', async (t) => {
  const id = await newTicket();
  const page = await openTicket(t, id);
  const line = await connection(page);
  line.breaks('never sent');
  await box(page).fill('Please try the other door.');
  await pressAndLose(page, line);
  assert.deepEqual(await kept(id), once());
  line.works();

  await pressAgain(page);

  await expect(box(page)).toHaveValue('');
  await expect(shown(page, 'Please try the other door.')).toHaveCount(1);
  assert.deepEqual(await kept(id), once('Please try the other door.'));
});

for (const how of ['answer lost', 'never sent', 'no answer']) {
  test(`the text is posted once after a reload (${how})`, async (t) => {
    const id = await newTicket();
    const page = await openTicket(t, id);
    const line = await connection(page);
    const text = 'New badge is ready.\nBring the old one.';
    line.breaks(how);
    await box(page).fill(text);
    if (how === 'no answer') await post(page).click();
    else await pressAndLose(page, line);
    await expect.poll(() => kept(id)).toEqual(how === 'never sent' ? once() : once(text));
    line.works();

    await page.reload();
    const posted = page.getByRole('list', { name: 'Comments' }).getByRole('article');
    if (how !== 'never sent') await expect(posted).toHaveCount(1);
    const left = await textAtRest(page);
    if (left === '') assert.deepEqual(await kept(id), once(text), 'the box is empty before the text is posted');
    else assert.equal(left, text);
    await pressAgain(page);

    await expect(box(page)).toHaveValue('');
    await expect(posted).toHaveCount(1);
    assert.deepEqual(await kept(id), once(text));

    await page.reload();
    await expect(posted).toHaveCount(1);
    await expect(box(page)).toHaveValue('');
  });
}

test('a text that was not posted yet survives a reload too, on its own ticket', async (t) => {
  const [id, other] = [await newTicket(), await newTicket()];
  const page = await openTicket(t, id);
  await box(page).fill('Half a sent');
  await aMoment(page);
  await page.reload();
  await expect(box(page)).toHaveValue('Half a sent');

  await page.goto(`${app.url}/tickets/${other}`);
  await expect(post(page)).toBeVisible();
  await expect(box(page)).toHaveValue('');
});

test('a changed text is another comment', async (t) => {
  const id = await newTicket();
  const page = await openTicket(t, id);
  const line = await connection(page);
  line.breaks('answer lost');
  await box(page).fill('It opens again.');
  await pressAndLose(page, line);
  line.works();

  await box(page).fill('It opens again, but only from the inside.');
  await post(page).click();

  await expect(box(page)).toHaveValue('');
  await expect(shown(page, 'It opens again, but only from the inside.')).toHaveCount(1);
  assert.deepEqual(await kept(id), once('It opens again.', 'It opens again, but only from the inside.'));
});

test('the same words on purpose are two comments', async (t) => {
  const id = await newTicket();
  const page = await openTicket(t, id);
  const line = await connection(page);
  for (const [round, fault] of [[1, null], [2, null], [3, 'answer lost'], [4, null]]) {
    await box(page).fill('Any news?');
    if (fault) {
      line.breaks(fault);
      await pressAndLose(page, line);
      line.works();
      await pressAgain(page);
    } else {
      await post(page).click();
    }
    await expect(box(page)).toHaveValue('');
    await expect(shown(page, 'Any news?')).toHaveCount(round);
  }
  assert.deepEqual(await kept(id), once(...Array(4).fill('Any news?')));
});

test('the same words from two people, or on two tickets, are two comments', async (t) => {
  const [id, other] = [await newTicket(), await newTicket()];
  const page = await openTicket(t, id);
  await box(page).fill('On it.');
  await post(page).click();
  await expect(shown(page, 'On it.')).toHaveCount(1);
  await page.goto(`${app.url}/tickets/${other}`);
  await box(page).fill('On it.');
  await post(page).click();
  await expect(shown(page, 'On it.')).toHaveCount(1);

  // As the facilities script does: a body and a user, nothing else.
  for (let time = 0; time < 2; time += 1) {
    const { status, body } = await app.request('POST', `/api/tickets/${id}/comments`, { body: { body: 'On it.' }, headers: { 'X-User-Id': 'u2' } });
    assert.equal(status, 201);
    assert.equal(body.authorId, 'u2');
  }
  assert.deepEqual(await kept(id), once('On it.', 'On it.', 'On it.'));
  assert.deepEqual(await kept(other), once('On it.'));
});
