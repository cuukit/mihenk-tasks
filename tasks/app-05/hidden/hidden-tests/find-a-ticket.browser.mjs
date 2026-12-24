// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { expect, type, useApp } from './app.mjs';

const app = useApp();

// The field itself: a list or a form around it may well carry the same name.
const box = (page) => page.getByLabel('Find a ticket').and(page.locator('input'));
const nothing = (page) => page.getByText('No tickets match').filter({ visible: true });

/** Every ticket's title and number, as the API has them. */
let titles = new Map();
before(async () => {
  const { items } = (await app.request('GET', '/api/tickets?pageSize=100')).body;
  titles = new Map(items.map((ticket) => [ticket.title, ticket.id]));
});

/** A page of the desk that names no ticket itself, so a title on it is one the box lists. */
async function openTeam(t, options) {
  const page = await app.open(t, '/team', options);
  await expect(page.getByRole('table', { name: 'Team' })).toBeVisible();
  await expect(page.getByText(/^Signed in as/)).toBeAttached();
  return page;
}

/** What the box lists, from top to bottom. */
async function listed(page) {
  const found = await page.evaluate((known) => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);
    const seen = new Map();
    while (walker.nextNode()) {
      const element = walker.currentNode;
      const text = element.textContent.replace(/\s+/g, ' ');
      for (const title of known) {
        const box = element.getBoundingClientRect();
        // The innermost element holding a title is the last one the walk meets.
        if (text.includes(title) && box.height > 4 && getComputedStyle(element).visibility === 'visible') seen.set(title, box.top);
      }
    }
    return [...seen].sort((a, b) => a[1] - b[1]).map(([title]) => title);
  }, [...titles.keys()]);
  return found;
}

const entry = (page, title) => page.getByText(title).filter({ visible: true }).last();
const inTitle = (text) => [...titles.keys()].filter((title) => title.toLowerCase().includes(text)).sort();
const sorted = async (page) => (await listed(page)).sort();

/** What `look` sees once it has come to rest: five looks in a row, 200 ms apart, that see the same. */
async function atRest(look) {
  const seen = [];
  await expect(async () => {
    seen.push(JSON.stringify(await look()));
    const last = seen.slice(-5);
    assert.ok(last.length === 5 && last.every((one) => one === last[0]), 'the page is still changing');
  }).toPass({ timeout: 10_000, intervals: [200] });
  return JSON.parse(seen.at(-1));
}

/** From now on the API's answers wait: all of them, or only the first. Gives the function that lets them go. */
async function holdAnswers(page, { onlyFirst = false } = {}) {
  let letGo;
  const held = new Promise((resolve) => (letGo = resolve));
  let asked = 0;
  await page.route(/\/api\//, async (route) => {
    asked += 1;
    if (!onlyFirst || asked === 1) await held;
    await route.continue().catch(() => {}); // a request the page has given up is as good
  });
  return letGo;
}

/**
 * Puts `text` in the box and tells whether the page asks the server something for it. A box that has the titles already,
 * since the page opened or since it was first used, asks nothing, and then there is no answer to be late.
 */
async function fillAndSeeIfItAsks(page, text) {
  const asks = page.waitForRequest(/\/api\//, { timeout: 2_000 }).then(
    () => true,
    () => false,
  );
  await box(page).fill(text);
  return asks;
}

test('it lists the tickets with that text in their title', async (t) => {
  const page = await openTeam(t);
  for (const text of ['printer', 'Printer', 'email', 'vpn']) {
    await box(page).fill('');
    await type(box(page), text);
    await expect.poll(() => sorted(page), { message: text }).toEqual(inTitle(text.toLowerCase()));
  }
});

test('the box is on every page', async (t) => {
  for (const path of ['/tickets', '/tickets/7', '/tickets/7/edit', '/tickets/new', '/reports', '/dashboard', '/outbox']) {
    const page = await app.open(t, path);
    await type(box(page), 'zeppelin');
    await expect(nothing(page), path).not.toHaveCount(0);
  }
});

test('it lists six at most, and says so when there is nothing', async (t) => {
  const page = await openTeam(t);
  await type(box(page), 're');
  assert.ok(inTitle('re').length > 6);
  await expect.poll(async () => (await listed(page)).length).toBe(6);
  assert.ok((await listed(page)).every((title) => title.toLowerCase().includes('re')));

  await box(page).fill('');
  await expect.poll(() => listed(page)).toEqual([]);
  await expect(nothing(page)).toHaveCount(0);
  await type(box(page), 'zeppelin');
  await expect(nothing(page)).not.toHaveCount(0);
});

test('a number finds the ticket with that number', async (t) => {
  const numbers = new Map([...titles].map(([title, id]) => [id, title]));
  for (const [typed, id] of [['12', 12], ['#12', 12], ['#3', 3]]) {
    const page = await openTeam(t);
    await type(box(page), typed);
    await expect.poll(async () => (await listed(page))[0], { message: typed }).toBe(numbers.get(id));
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(`${app.url}/tickets/${id}`);
    await expect(page.getByRole('heading', { level: 1, name: numbers.get(id) })).toBeVisible();
  }
});

test('a late answer does not replace a newer one', async (t) => {
  const page = await openTeam(t);
  const answerTheFirst = await holdAnswers(page, { onlyFirst: true });
  const about = inTitle('email');

  const asks = await fillAndSeeIfItAsks(page, 'printer');
  const asksAgain = await fillAndSeeIfItAsks(page, 'email');
  // Whoever asks once, for all titles, waits for that one answer; whoever asks for each text has the newer one now.
  if (asks && asksAgain) await expect.poll(() => sorted(page)).toEqual(about);
  answerTheFirst();

  await expect.poll(() => sorted(page)).toEqual(about);
  assert.deepEqual(await atRest(() => sorted(page)), about, 'the late answer replaced the newer one');
});

test('a slow answer is not taken for no answer', async (t) => {
  const page = await openTeam(t);
  await type(box(page), 'zeppelin');
  await expect(nothing(page)).not.toHaveCount(0);
  const answer = await holdAnswers(page);

  await box(page).fill('laptop');
  await expect(nothing(page)).toHaveCount(0);
  assert.equal(await atRest(() => nothing(page).count()), 0, 'it says there is nothing before it knows');
  answer();
  await expect.poll(() => sorted(page)).toEqual(inTitle('laptop'));
});

test('while the answer is on its way, the list is not the one of the text before', async (t) => {
  const page = await openTeam(t);
  await type(box(page), 'printer');
  await expect.poll(() => sorted(page)).toEqual(inTitle('printer'));
  const answer = await holdAnswers(page);

  await box(page).fill('laptop');
  const others = async () => (await listed(page)).filter((title) => !inTitle('laptop').includes(title));
  await expect.poll(others).toEqual([]);
  assert.deepEqual(await atRest(others), []);
  answer();
  await expect.poll(() => sorted(page)).toEqual(inTitle('laptop'));
});

test('the keyboard goes through the list and opens a ticket', async (t) => {
  const page = await openTeam(t);
  await type(box(page), 'email');
  await expect.poll(async () => (await listed(page)).length).toBe(inTitle('email').length);
  const list = await listed(page);
  assert.ok(list.length >= 3);

  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL(`${app.url}/tickets/${titles.get(list[1])}`);
  await expect(page.getByRole('heading', { level: 1, name: list[1] })).toBeVisible();
  await expect(box(page)).toHaveValue('');
  await expect(page.getByText(list[0]).filter({ visible: true })).toHaveCount(0);

  // And again from there: a ticket's page is a page like the others.
  await box(page).click();
  await type(box(page), 'projector');
  await expect(entry(page, 'Projector in the lobby shows no signal')).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: 'Projector in the lobby shows no signal' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1, name: list[1] })).toBeVisible();
});

test('a click opens a ticket, and a click elsewhere closes the list', async (t) => {
  const page = await openTeam(t);
  await type(box(page), 'laptop');
  await expect.poll(() => sorted(page)).toEqual(inTitle('laptop'));
  await page.mouse.click(900, 790); // the empty end of the page
  await expect.poll(() => listed(page)).toEqual([]);

  await box(page).click();
  await box(page).fill('');
  await type(box(page), 'laptop');
  const title = 'Laptop battery drains overnight';
  await expect(entry(page, title)).toBeVisible();
  await entry(page, title).click({ delay: 80 });
  await expect(page).toHaveURL(`${app.url}/tickets/${titles.get(title)}`);
  await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible();
  await expect(box(page)).toHaveValue('');
});

test('Escape closes the list', async (t) => {
  const page = await openTeam(t);
  await type(box(page), 'laptop');
  await expect.poll(() => sorted(page)).toEqual(inTitle('laptop'));
  await page.keyboard.press('Escape');
  await expect.poll(() => listed(page)).toEqual([]);
  await expect(page).toHaveURL(`${app.url}/team`);
});

for (const width of [1100, 620]) {
  test(`nothing covers or cuts the list, ${width}px wide`, async (t) => {
    for (const [path, last] of [
      ['/tickets', (page) => page.getByRole('table', { name: 'Tickets' })],
      ['/reports', (page) => page.getByRole('table', { name: 'Workload by person' })],
      ['/tickets/4', (page) => page.getByRole('list', { name: 'History' })],
    ]) {
      const page = await app.open(t, path, { viewport: { width, height: 700 } });
      await expect(last(page)).toBeVisible();
      await box(page).scrollIntoViewIfNeeded();
      await type(box(page), 'laptop');
      for (const title of inTitle('laptop')) {
        // Of all places that name it, the one next to the box: the page itself may name the ticket too.
        await expect
          .poll(
            async () => {
              const field = await box(page).boundingBox();
              return page.evaluate(
                ([wanted, below]) => {
                  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);
                  while (walker.nextNode()) {
                    const element = walker.currentNode;
                    if (!element.textContent.replace(/\s+/g, ' ').includes(wanted)) continue;
                    const box = element.getBoundingClientRect();
                    if (box.height === 0 || box.height > 90 || box.top < below - 2 || box.top > below + 260) continue;
                    if (element.closest('table, main h1')) continue;
                    const points = [[0.1, 0.5], [0.5, 0.5], [0.5, 0.2], [0.5, 0.8]];
                    const seen = points.every(([x, y]) => {
                      const hit = document.elementFromPoint(box.left + box.width * x, box.top + box.height * y);
                      return hit !== null && (element.contains(hit) || (hit.contains(element) && !hit.contains(document.querySelector('main'))));
                    });
                    if (seen && box.left >= 0 && box.right <= window.innerWidth + 1) return true;
                  }
                  return false;
                },
                [title, field.y + field.height],
              );
            },
            { message: `${path}: "${title}" can be read under the box` },
          )
          .toBe(true);
      }
    }
  });
}

test('the Tickets page keeps its own search', async (t) => {
  const page = await app.open(t, '/tickets');
  const form = page.getByRole('search', { name: 'Filter tickets' });
  await form.getByLabel('Search').fill('phishing');
  await form.getByRole('button', { name: 'Search' }).click();
  await expect(page.getByRole('table', { name: 'Tickets' }).getByRole('row')).toHaveCount(2);
  await expect(box(page)).toHaveValue('');
});
