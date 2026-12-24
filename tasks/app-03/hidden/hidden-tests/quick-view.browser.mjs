// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { expect, type, useApp } from './app.mjs';

const app = useApp();

const quickView = (page, name) =>
  page
    .getByRole('list', { name: 'Products' })
    .getByRole('listitem')
    .filter({ has: page.getByRole('heading', { name }) })
    .getByRole('button', { name: /quick view/i });
const windowOf = (page) => page.getByRole('dialog');
const quantity = (page) => windowOf(page).getByRole('spinbutton');
const more = (page) => windowOf(page).getByRole('button', { name: /increase|^\+$/i });
const less = (page) => windowOf(page).getByRole('button', { name: /decrease|^[−–-]$/i });
const addToCart = (page) => windowOf(page).getByRole('button', { name: /^add\b.*\bto cart\b/i });
const details = (page) => windowOf(page).getByRole('link', { name: /see full details/i });

async function openList(t, options) {
  const page = await app.open(t, '/products', options);
  await expect(page.getByText('14 products')).toBeVisible();
  return page;
}

async function look(page, name) {
  await quickView(page, name).press('Enter');
  await expect(windowOf(page).getByText(name).first()).toBeVisible();
}

/** Where the focus is: 'window', 'page' behind it, or 'nowhere' (the browser's own controls). */
const focusIn = (page) =>
  page.evaluate(() => {
    const active = document.activeElement;
    if (!active || active === document.body || active === document.documentElement) return 'nowhere';
    return active.closest('dialog, [role="dialog"]') ? 'window' : 'page';
  });

/** Whether a person can see and touch the middle of this element, at one of the places it can be scrolled to. */
const reachable = (locator) =>
  locator.evaluate((element) =>
    ['nearest', 'center', 'start', 'end'].some((block) => {
      element.scrollIntoView({ block, behavior: 'instant' });
      const box = element.getBoundingClientRect();
      const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      return box.top >= -1 && box.bottom <= window.innerHeight + 1 && hit !== null && (element.contains(hit) || hit.contains(element));
    }),
  );

/** How far the page is scrolled, however it is held in place. */
const scrolled = (page) => page.evaluate(() => Math.round(document.querySelector('main').getBoundingClientRect().top));

/** What `look` sees once it has come to rest: five looks in a row, 200 ms apart, that see the same. */
async function atRest(look) {
  const seen = [];
  await expect(async () => {
    seen.push(await look());
    const last = seen.slice(-5);
    assert.ok(last.length === 5 && last.every((one) => one === last[0]), 'the page is still changing');
  }).toPass({ timeout: 10_000, intervals: [200] });
  return seen.at(-1);
}

test('it shows the product over the list', async (t) => {
  const page = await openList(t);
  await quickView(page, 'Chef Knife').click();
  const shown = windowOf(page);
  await expect(shown.getByText('Chef Knife').first()).toBeVisible();
  await expect(shown.getByText('$75.00').first()).toBeVisible();
  const { stock, description } = (await app.request('GET', '/api/products/p-110')).body;
  await expect(shown.getByText(description).first()).toBeVisible();
  // How many there are, or that there are some: "what is in stock" can be either.
  await expect(shown.getByText(new RegExp(`\\b${stock}\\b|in stock`, 'i')).first()).toBeVisible();
  await expect(page.getByText('14 products')).toBeVisible();
});

/** Types over the quantity, as the browser selects a field's text for whoever tabs into it. */
async function typeQuantity(page, text) {
  await quantity(page).selectText();
  await type(quantity(page), text);
  await expect(quantity(page)).toHaveValue(text);
}

test('the quantity can be changed without losing one’s place', async (t) => {
  const page = await openList(t);
  await look(page, 'Fountain Pen');

  await quantity(page).focus();
  await page.keyboard.press('ArrowUp');
  await expect(quantity(page)).toHaveValue('2');
  await expect(quantity(page)).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(quantity(page)).toHaveValue('3');
  await expect(quantity(page)).toBeFocused();
  await typeQuantity(page, '2');
  await expect(quantity(page)).toBeFocused();

  for (const value of ['3', '4']) {
    await more(page).focus();
    await page.keyboard.press('Enter');
    await expect(quantity(page)).toHaveValue(value);
    await expect(more(page)).toBeFocused();
  }

  await addToCart(page).focus();
  await page.keyboard.press('Enter');
  await expect(windowOf(page)).toHaveCount(0);
  await expect(page.getByText('Added Fountain Pen to your cart')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Cart, 4 items' })).toBeVisible();
  await expect(quickView(page, 'Fountain Pen')).toBeFocused();
});

test('the last step up or down leaves the keyboard in the window', async (t) => {
  const page = await openList(t);
  const { stock } = (await app.request('GET', '/api/products/p-103')).body;
  await look(page, 'Brass Desk Lamp');

  for (const [step, from, to] of [
    [less, 2, 1],
    [more, stock - 1, stock],
  ]) {
    await typeQuantity(page, String(from));
    await step(page).focus();
    await page.keyboard.press('Enter');
    await expect(quantity(page)).toHaveValue(String(to));
    // On the button, on the number or elsewhere in the window; a button that is switched off lets go a moment later.
    assert.equal(await atRest(() => focusIn(page)), 'window', `after the step to ${to}`);
  }
});

test('the keyboard stays in the window, and comes back to the button it left', async (t) => {
  const page = await openList(t);
  await look(page, 'Brass Desk Lamp');
  await expect.poll(() => focusIn(page)).toBe('window');

  for (const key of ['Tab', 'Shift+Tab']) {
    const places = [];
    for (let press = 0; press < 14; press += 1) {
      await page.keyboard.press(key);
      places.push(await focusIn(page));
    }
    assert.ok(!places.includes('page'), `${key} left the window: ${places.join(', ')}`);
    assert.ok(places.includes('window'));
  }

  await page.keyboard.press('Escape');
  await expect(windowOf(page)).toHaveCount(0);
  await expect(quickView(page, 'Brass Desk Lamp')).toBeFocused();
});

test('the list stays where it is', async (t) => {
  const page = await openList(t, { viewport: { width: 1000, height: 500 } });
  await quickView(page, 'Fountain Pen').scrollIntoViewIfNeeded();
  // The wheel does move this page, so a page that stays put below is one that was held.
  await page.mouse.move(8, 250);
  const before = await scrolled(page);
  await page.mouse.wheel(0, 60);
  await expect.poll(() => scrolled(page)).not.toBe(before);
  await quickView(page, 'Fountain Pen').scrollIntoViewIfNeeded();
  await quickView(page, 'Fountain Pen').focus();
  const place = await atRest(() => scrolled(page));

  await page.keyboard.press('Enter');
  await expect(windowOf(page)).toBeVisible();
  await details(page).focus();
  // Somebody who tries to scroll it, again and again.
  for (let turn = 0; turn < 10; turn += 1) {
    await page.mouse.wheel(0, 60);
    await page.keyboard.press('PageDown');
    assert.equal(await scrolled(page), place, 'the list moved behind the window');
  }
  assert.equal(await atRest(() => scrolled(page)), place, 'the list moved behind the window');

  await page.keyboard.press('Escape');
  await expect(windowOf(page)).toHaveCount(0);
  assert.equal(await atRest(() => scrolled(page)), place, 'the list is in the same place');
});

for (const viewport of [{ width: 640, height: 240 }, { width: 320, height: 300 }]) {
  test(`everything can be reached on ${viewport.width} by ${viewport.height}`, async (t) => {
    const page = await openList(t, { viewport, hasTouch: true });
    await look(page, 'Cast Iron Skillet');
    const shown = windowOf(page);
    for (const part of [
      shown.getByText('Cast Iron Skillet').first(),
      shown.getByText('$49.00').first(),
      quantity(page),
      addToCart(page),
      details(page),
      shown.getByText('Cast Iron Skillet').first(),
    ]) {
      await expect.poll(() => reachable(part), { message: `${part} can be reached` }).toBe(true);
    }
  });
}

test('"See full details" leaves the window behind', async (t) => {
  const page = await openList(t, { viewport: { width: 800, height: 400 } });
  await look(page, 'Chef Knife');
  await details(page).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Chef Knife' })).toBeVisible();
  await expect(page).toHaveURL((url) => url.pathname === '/products/p-110');
  await expect(windowOf(page)).toHaveCount(0);

  // The product's page scrolls as any other.
  const before = await scrolled(page);
  await page.mouse.move(400, 200);
  await expect(async () => {
    await page.mouse.wheel(0, 100);
    assert.notEqual(await scrolled(page), before);
  }).toPass({ timeout: 10_000 });

  await page.goBack();
  await expect(page.getByText('14 products')).toBeVisible();
  await expect(windowOf(page)).toHaveCount(0);
});

test('what is out of stock can be seen, not added', async (t) => {
  const page = await openList(t);
  await look(page, 'Folding Camp Stool');
  await expect(windowOf(page).getByText(/out of stock/i).first()).toBeVisible();
  await expect(details(page)).toBeVisible();
  await expect(windowOf(page).getByRole('button', { name: /^add\b/i, disabled: false })).toHaveCount(0);
});

test('the shop’s other windows still work', async (t) => {
  const page = await openList(t);
  await page.getByRole('button', { name: 'Add Chef Knife to cart' }).click();
  await page.getByRole('link', { name: 'Cart, 1 item' }).click();
  await page.getByRole('button', { name: 'Empty cart' }).click();
  await windowOf(page).getByRole('button', { name: 'Keep items' }).click();
  await expect(windowOf(page)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Empty cart' })).toBeFocused();
  await page.getByRole('button', { name: 'Empty cart' }).click();
  await windowOf(page).getByRole('button', { name: 'Empty cart' }).click();
  await expect(page.getByText('Your cart is empty')).toBeVisible();
});
