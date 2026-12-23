// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { expect, type, useApp } from './app.mjs';

const app = useApp();

const box = (page) => page.getByLabel('Find a ticket');
const NOTHING = 'No tickets match';

/** Every ticket's title and number, as the API has them. */
let titles = new Map();
before(async () => {
  const { items } = (await app.request('GET', '/api/tickets?pageSize=100')).body;
  titles = new Map(items.map((ticket) => [ticket.title, ticket.id]));
});

/** A page of the desk that names no ticket itself, so a title on it is one the box lists. */
async function openTeam(t, options) {
  const page = await app.open(t, '/team', options);
  await expect(page.getByRole('heading', { level: 1, name: 'Team' })).toBeVisible();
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
        if (text.includes(title) && box.height > 0 && getComputedStyle(element).visibility === 'visible') seen.set(title, box.top);
      }
    }
    return [...seen].sort((a, b) => a[1] - b[1]).map(([title]) => title);
  }, [...titles.keys()]);
  return found;
}

const entry = (page, title) => page.getByText(title).filter({ visible: true }).last();
const inTitle = (text) => [...titles.keys()].filter((title) => title.toLowerCase().includes(text)).sort();
const sorted = async (page) => (await listed(page)).sort();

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
    await expect(page.getByText(NOTHING), path).toBeVisible();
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
  await expect(page.getByText(NOTHING)).toBeHidden();
  await type(box(page), 'zeppelin');
  await expect(page.getByText(NOTHING)).toBeVisible();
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
  await page.waitForLoadState('networkidle');
  let answerTheFirst;
  const later = new Promise((resolve) => (answerTheFirst = resolve));
  let asked = 0;
  let answeredFirst = false;
  await page.route(/\/api\//, async (route) => {
    asked += 1;
    const first = asked === 1;
    const response = await route.fetch();
    if (first) await later;
    await route.fulfill({ response }).catch(() => {}); // a request given up by the page is as good
    if (first) answeredFirst = true;
  });

  await box(page).fill('printer');
  await expect.poll(() => asked).toBeGreaterThan(0);
  await box(page).fill('email');
  const about = inTitle('email');
  // Whoever asks once and looks through the answer in the page waits for that one answer.
  await expect.poll(async () => asked > 1 && (await sorted(page)).join() === about.join(), { timeout: 3_000 }).toBe(true).catch(() => {});
  answerTheFirst();
  await expect.poll(() => answeredFirst).toBe(true);
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));

  await expect.poll(() => sorted(page)).toEqual(about);
});

test('a slow answer is not taken for no answer', async (t) => {
  const page = await openTeam(t);
  await page.waitForLoadState('networkidle');
  await type(box(page), 'zeppelin');
  await expect(page.getByText(NOTHING)).toBeVisible();
  let answer;
  const held = new Promise((resolve) => (answer = resolve));
  await page.route(/\/api\//, async (route) => {
    await held;
    await route.continue();
  });
  await box(page).fill('laptop');
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  await expect(page.getByText(NOTHING)).toBeHidden();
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
  await expect(page.getByText(list[0])).toBeHidden();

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
    for (const path of ['/tickets', '/reports', '/tickets/4']) {
      const page = await app.open(t, path, { viewport: { width, height: 700 } });
      await page.waitForLoadState('networkidle');
      await box(page).scrollIntoViewIfNeeded();
      const field = await box(page).boundingBox();
      await type(box(page), 'laptop');
      for (const title of inTitle('laptop')) {
        // Of all places that name it, the one next to the box: the page itself may name the ticket too.
        await expect
          .poll(
            () =>
              page.evaluate(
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
              ),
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
