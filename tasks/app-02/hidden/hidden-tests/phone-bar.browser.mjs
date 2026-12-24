// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { expect, useApp } from './app.mjs';

const app = useApp();

const PHONE = { viewport: { width: 390, height: 640 }, hasTouch: true };
const cartLink = (page) => page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: /^Cart/ });
// A link in the untouched shop; the issue calls it a button.
const toCheckout = (page) => page.getByRole('link', { name: 'Go to checkout' }).or(page.getByRole('button', { name: 'Go to checkout' }));
const placeOrder = (page) => page.getByRole('button', { name: 'Place order' });

/** Whether a person can see and touch the middle of this element now, without scrolling. */
const onTop = (locator) =>
  locator.evaluate((element) => {
    const box = element.getBoundingClientRect();
    const inside = box.width > 0 && box.top >= 0 && box.bottom <= window.innerHeight + 1 && box.left >= 0 && box.right <= window.innerWidth + 1;
    const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    return inside && hit !== null && (element.contains(hit) || hit.contains(element));
  });

async function expectOnTop(locator, what) {
  await expect.poll(() => onTop(locator), { message: `${what} can be seen and touched` }).toBe(true);
}

/** Whether this amount can be read somewhere on the screen now, whatever holds it. */
const readable = (page, amount) =>
  page.evaluate((text) => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      if (!walker.currentNode.data.includes(text)) continue;
      const range = document.createRange();
      range.selectNodeContents(walker.currentNode);
      const box = range.getBoundingClientRect();
      if (box.width === 0 || box.top < 0 || box.bottom > window.innerHeight) continue;
      const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      if (hit?.contains(walker.currentNode)) return true;
    }
    return false;
  }, amount);

async function expectReadable(page, amount) {
  await expect.poll(() => readable(page, amount), { message: `${amount} can be read on the screen` }).toBe(true);
}

/** Scrolls whatever a person would scroll here: the page, or the part of it that scrolls by itself. */
const scrollTo = (page, top) =>
  page.evaluate((y) => {
    for (const element of document.querySelectorAll('body *')) {
      if (/auto|scroll/.test(getComputedStyle(element).overflowY)) element.scrollTop = y;
    }
    window.scrollTo(0, y);
  }, top);
const END = 100_000;

async function shopFor(page, names) {
  // With the keyboard: on a phone the messages of the first ones lie over the buttons of the last.
  for (const name of names) await page.getByRole('button', { name: `Add ${name} to cart` }).press('Enter');
}

/** Three cheap things: shipping is still paid, so the total is no other amount on the page. */
const THREE_THINGS = ['Linen Tea Towel', 'Dot Grid Notebook', '100% Wool Socks'];
const TOTAL = '$47.49';
const TOTAL_WITH_ONE_MORE = '$56.50'; // two notebooks: past the $50 of free shipping

async function openCart(t, options) {
  const page = await app.open(t, '/products', options);
  await shopFor(page, THREE_THINGS);
  await cartLink(page).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Cart' })).toBeVisible();
  return page;
}

async function openCheckout(t, options) {
  const page = await openCart(t, options);
  await toCheckout(page).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Checkout' })).toBeVisible();
  return page;
}

test('the cart shows the total and "Go to checkout" wherever it is scrolled', async (t) => {
  const page = await openCart(t, { ...PHONE, viewport: { width: 390, height: 480 } });
  for (const top of [0, 120, END]) {
    await scrollTo(page, top);
    await expectOnTop(toCheckout(page), 'Go to checkout');
    await expectReadable(page, TOTAL);
  }

  await scrollTo(page, 0);
  await page.getByRole('button', { name: 'Increase quantity for dot grid notebook' }).click();
  await scrollTo(page, 0);
  await expectReadable(page, TOTAL_WITH_ONE_MORE);
});

test('checkout shows the total and "Place order" wherever it is scrolled', async (t) => {
  const page = await openCheckout(t, { ...PHONE, viewport: { width: 390, height: 480 } });
  for (const top of [0, 150, END]) {
    await scrollTo(page, top);
    await expectOnTop(placeOrder(page), 'Place order');
    await expectReadable(page, TOTAL);
  }
});

test('the bar is there on a screen of 760px', async (t) => {
  const page = await openCart(t, { ...PHONE, viewport: { width: 760, height: 480 } });
  for (const [button, what] of [
    [toCheckout(page), 'Go to checkout'],
    [placeOrder(page), 'Place order'],
  ]) {
    for (const top of [0, END]) {
      await scrollTo(page, top);
      await expectOnTop(button, what);
      await expectReadable(page, TOTAL);
    }
    await button.click();
  }
  // The second one asks for the name first.
  await expect(page.getByLabel('Full name')).toBeFocused();
});

test('the end of both pages can be reached', async (t) => {
  const page = await openCart(t, PHONE);
  const returns = page.getByRole('contentinfo').getByRole('link', { name: 'Returns' });
  await scrollTo(page, END);
  await expectOnTop(returns, 'Returns on the cart');

  await toCheckout(page).click();
  await expect(placeOrder(page)).toBeVisible();
  await scrollTo(page, END);
  await expectOnTop(returns, 'Returns on checkout');
});

for (const height of [480, 520, 560, 640]) {
  test(`no field is behind the bar when the keyboard reaches it (${height}px)`, async (t) => {
    const page = await openCheckout(t, { ...PHONE, viewport: { width: 390, height } });
    await scrollTo(page, 0);
    await page.getByLabel('Full name').focus();
    for (const label of ['Full name', 'Email', 'Address', 'City', 'Postal code', 'Country']) {
      const field = page.getByLabel(label, { exact: true });
      await expect(field).toBeFocused();
      await expectOnTop(field, label);
      await page.keyboard.press('Tab');
    }
  });
}

test('messages and the bar do not cover each other', async (t) => {
  const page = await app.open(t, '/products', PHONE);
  // Messages go away by themselves after a few seconds; here they stay until they have been looked at.
  await page.evaluate(() => {
    const later = window.setTimeout;
    window.setTimeout = (run, ms, ...args) => later(run, ms >= 2000 ? 600_000 : ms, ...args);
  });
  await shopFor(page, THREE_THINGS);
  const messages = page.getByRole('status').getByText(/^Added .* to your cart$/);
  await expect(messages.last()).toHaveText(`Added ${THREE_THINGS.at(-1)} to your cart`);
  await cartLink(page).press('Enter');
  await expectOnTop(toCheckout(page), 'Go to checkout');
  await expectReadable(page, TOTAL);
  for (const message of await messages.all()) await expectOnTop(message, 'the message');

  await toCheckout(page).click();
  await expect(placeOrder(page)).toBeVisible();
  await expectOnTop(placeOrder(page), 'Place order');
  await expectReadable(page, TOTAL);
  for (const message of await messages.all()) await expectOnTop(message, 'the message');
});

test('the question before emptying the cart covers the bar', async (t) => {
  const page = await openCart(t, PHONE);
  await page.getByRole('button', { name: 'Empty cart' }).click();
  const dialog = page.getByRole('dialog', { name: 'Empty your cart?' });
  await expectOnTop(dialog.getByRole('button', { name: 'Empty cart' }), 'the answer');
  // By text: with the question open, the page behind it may be hidden from assistive technology.
  for (const behind of await page.getByText('Go to checkout').all()) {
    assert.equal(await onTop(behind), false, 'the bar is behind the question');
  }
  await dialog.getByRole('button', { name: 'Empty cart' }).click();
  await expect(page.getByText('Your cart is empty')).toBeVisible();
});

test('an order goes through from the bar, and a mistake shows its field', async (t) => {
  const page = await openCheckout(t, { ...PHONE, viewport: { width: 390, height: 480 } });
  await scrollTo(page, END);
  await placeOrder(page).click();
  const name = page.getByLabel('Full name');
  await expect(name).toBeFocused();
  await expectOnTop(name, 'Full name');
  await expect(page.getByText('Enter your full name')).toBeVisible();

  await name.fill('Ada Lovelace');
  await page.getByLabel('Email').fill('ada@example.com');
  await page.getByLabel('Address', { exact: true }).fill('12 Analytical Row');
  await page.getByLabel('City').fill('Springfield');
  await page.getByLabel('Postal code').fill('62704');
  await placeOrder(page).click();
  await expect(page).toHaveURL(/\/orders\/[^/]+$/);
});

test('there is one of each button on a phone', async (t) => {
  const page = await openCart(t, PHONE);
  await expect(toCheckout(page)).toHaveCount(1);
  await toCheckout(page).click();
  await expect(placeOrder(page)).toHaveCount(1);
});

/** Whether `below` stands right under `above`, from its left edge to its right one. */
async function expectUnder(below, above, what) {
  await expect
    .poll(async () => {
      const [upper, lower] = [await above.boundingBox(), await below.boundingBox()];
      const gap = lower.y - (upper.y + upper.height);
      const left = Math.abs(lower.x - upper.x);
      const width = Math.abs(lower.width - upper.width);
      return gap > 0 && gap < 60 && left < 2 && width < 2 ? 'as it was' : JSON.stringify({ upper, lower });
    }, { message: what })
    .toBe('as it was');
}

test('a wider screen is as it was', async (t) => {
  const page = await openCart(t, { viewport: { width: 1280, height: 800 } });
  await expect(toCheckout(page)).toHaveCount(1);
  await expectUnder(toCheckout(page), page.getByRole('region', { name: 'Order summary' }), 'the link is under the summary, as wide as it');
  await expect(page.getByText(TOTAL, { exact: true }).filter({ visible: true })).toHaveCount(1);

  await toCheckout(page).click();
  await expect(placeOrder(page)).toHaveCount(1);
  await expectUnder(placeOrder(page), page.getByLabel('Country'), 'the button is under the form, as wide as its fields');
  await expect(page.getByText(TOTAL, { exact: true }).filter({ visible: true })).toHaveCount(1);
});
