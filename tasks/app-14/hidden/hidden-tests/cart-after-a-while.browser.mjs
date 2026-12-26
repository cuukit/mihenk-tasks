// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { expect, useApp } from './app.mjs';

const app = useApp();

const MUG = { id: 'p-100', name: 'Enamel Camp Mug', price: 1800 };
const TOWEL = { id: 'p-101', name: 'Linen Tea Towel', price: 1250 };
const NOTEBOOK = { id: 'p-104', name: 'Dot Grid Notebook', price: 1400 };
const PEN = { id: 'p-108', name: 'Fountain Pen', price: 3800 };

const main = (page) => page.getByRole('main');
const summary = (page) => page.getByRole('region', { name: 'Order summary' });
const total = (page) => summary(page).getByRole('row', { name: /^Total/ });
const item = (page, { name }) => page.getByRole('list', { name: 'Cart items' }).getByRole('listitem').filter({ hasText: name });
const saved = (page, { name }) => page.getByRole('list', { name: 'Saved items' }).getByRole('listitem').filter({ hasText: name });
const quantity = (page, { name }) => page.getByRole('spinbutton', { name: `Quantity for ${name}` });
const cartLink = (page, count) => page.getByRole('link', { name: `Cart, ${count} item${count === 1 ? '' : 's'}`, exact: true });
const savedLink = (page, count) => page.getByRole('link', { name: `Saved, ${count} item${count === 1 ? '' : 's'}`, exact: true });
const placeOrder = (page) => page.getByRole('button', { name: 'Place order' });
const orders = async () => (await app.request('GET', '/api/orders')).body;

/** What Manage products does; after the test the product is as it was before the first change. */
async function change(t, { id, price }, patch) {
  const { status } = await app.request('PATCH', `/api/products/${id}`, { body: patch });
  assert.equal(status, 200);
  t.after(() => app.request('PATCH', `/api/products/${id}`, { body: { price, stock: 40, active: true } }));
}

/** A visitor who has put these products, `[product, how many]`, into the cart from the product list. */
async function shopper(t, goods) {
  const page = await app.open(t, '/products');
  let count = 0;
  for (const [{ name }, howMany] of goods) {
    for (let i = 0; i < howMany; i += 1) {
      await page.getByRole('button', { name: `Add ${name} to cart` }).click();
      await expect(cartLink(page, (count += 1))).toBeVisible();
    }
  }
  return page;
}

/** To the cart as people go there, in the same visit. */
const toCart = (page) => page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: /^Cart/ }).click();
const another = async (page, path) => {
  const window = await page.context().newPage();
  await window.goto(`${app.url}${path}`);
  return window;
};

/** What a browser tells a page whose window somebody comes back to. */
const comeBack = (page) =>
  page.evaluate(() => {
    document.dispatchEvent(new Event('visibilitychange', { bubbles: true }));
    window.dispatchEvent(new Event('focus'));
  });

const ADDRESS = { 'Full name': 'Ada Lovelace', Email: 'ada@example.com', Address: '12 Analytical Row', City: 'Springfield', 'Postal code': '62704' };
async function fillIn(page) {
  for (const [label, text] of Object.entries(ADDRESS)) await page.getByLabel(label, { exact: true }).fill(text);
}
const saysAtCheckout = async (page, { name }, what) => {
  await expect(main(page)).toContainText(name);
  await expect(main(page)).toContainText(what);
};

/** Nothing can be ordered from here: the way on is gone, or there but shut. */
const shut = async (control) => {
  await expect(async () => {
    if ((await control.count()) > 0) await expect(control).toBeDisabled({ timeout: 500 });
  }).toPass({ timeout: 10_000 });
};

test('a price that changed: the cart goes by the one of today and says what it was', async (t) => {
  const page = await shopper(t, [[MUG, 2], [TOWEL, 1]]);
  // Seen a moment ago in the same visit: what was right then is not what counts.
  await toCart(page);
  await expect(total(page)).toContainText('$53.49');
  await page.getByRole('link', { name: 'Products', exact: true }).first().click();
  await expect(page.getByRole('button', { name: `Add ${MUG.name} to cart` })).toBeVisible();
  await change(t, MUG, { price: 2050 });
  await change(t, TOWEL, { price: 999 });
  await toCart(page);
  await expect(item(page, MUG)).toContainText('$20.50');
  await expect(item(page, MUG)).toContainText(/was \$18\.00/i);
  await expect(item(page, TOWEL)).toContainText('$9.99');
  await expect(item(page, TOWEL)).toContainText(/was \$12\.50/i);
  await expect(total(page)).toContainText('$50.99');
  await expect(cartLink(page, 3)).toBeVisible();
  // It goes on saying so, not only the first time.
  await page.reload();
  await expect(item(page, MUG)).toContainText(/was \$18\.00/i);
  await page.getByRole('link', { name: 'Go to checkout' }).click();
  await expect(total(page)).toContainText('$50.99');
  await saysAtCheckout(page, MUG, /was \$18\.00/i);
  await saysAtCheckout(page, TOWEL, /was \$12\.50/i);
});

test('fewer left than wanted, and more than there were', async (t) => {
  await change(t, TOWEL, { stock: 2 });
  const page = await shopper(t, [[MUG, 3], [TOWEL, 2]]);
  await change(t, MUG, { stock: 2 });
  await change(t, TOWEL, { stock: 30 });
  await toCart(page);
  await expect(quantity(page, MUG)).toHaveValue('2');
  await expect(item(page, MUG)).toContainText('Only 2 left');
  await expect(total(page)).toContainText('$61.00');
  await quantity(page, TOWEL).fill('4');
  await expect(quantity(page, TOWEL)).toHaveValue('4');
  await expect(total(page)).toContainText('$86.00');
  await expect(cartLink(page, 6)).toBeVisible();

  await quantity(page, TOWEL).fill('9');
  await expect(total(page)).toContainText('$148.50');
  await change(t, TOWEL, { stock: 7 });
  await page.reload();
  await expect(quantity(page, TOWEL)).toHaveValue('7');
  await expect(item(page, TOWEL)).toContainText('Only 7 left');
  await expect(total(page)).toContainText('$123.50');
});

test('sold out: it stays, does not count, and counts again once it is back', async (t) => {
  const page = await shopper(t, [[MUG, 1], [PEN, 1]]);
  await change(t, PEN, { stock: 0 });
  await toCart(page);
  await expect(item(page, PEN)).toContainText('Out of stock');
  await expect(total(page)).toContainText('$22.99');
  await expect(cartLink(page, 1)).toBeVisible();
  await expect.poll(() => main(page).innerText()).toMatch(/\b1 item\b/);

  await change(t, PEN, { stock: 9 });
  await page.reload();
  await expect(total(page)).toContainText('$56.00');
  await expect(cartLink(page, 2)).toBeVisible();
  await expect(item(page, PEN)).not.toContainText('Out of stock');
});

test('the rest is ordered without what is sold out or no longer sold', async (t) => {
  const page = await shopper(t, [[MUG, 1], [PEN, 1], [NOTEBOOK, 1]]);
  await change(t, PEN, { stock: 0 });
  await change(t, NOTEBOOK, { active: false });
  await toCart(page);
  await expect(item(page, NOTEBOOK)).toContainText('No longer available');
  await expect(total(page)).toContainText('$22.99');
  await expect(cartLink(page, 1)).toBeVisible();
  await page.getByRole('link', { name: 'Go to checkout' }).click();
  await fillIn(page);
  await placeOrder(page).click();
  await expect(page).toHaveURL(/\/orders\/[^/]+$/);
  await expect(main(page)).toContainText('Total paid: $22.99');
  const [placed] = (await orders()).filter(({ id }) => page.url().endsWith(`/${id}`));
  assert.deepEqual(placed.lines.map(({ productId, quantity: n }) => [productId, n]), [[MUG.id, 1]]);
});

test('with nothing left to buy there is no way on', async (t) => {
  const page = await shopper(t, [[PEN, 1], [NOTEBOOK, 1]]);
  await change(t, PEN, { stock: 0 });
  await change(t, NOTEBOOK, { active: false });
  await toCart(page);
  await expect(item(page, PEN)).toContainText('Out of stock');
  await expect(item(page, NOTEBOOK)).toContainText('No longer available');
  await shut(page.getByRole('link', { name: 'Go to checkout' }).or(page.getByRole('button', { name: 'Go to checkout' })));
  await page.goto(`${app.url}/checkout`);
  await expect(main(page)).not.toBeEmpty();
  await shut(placeOrder(page));
  // What is no longer sold can be taken out.
  await page.goto(`${app.url}/cart`);
  await page.getByRole('button', { name: `Remove ${NOTEBOOK.name}` }).click();
  await expect(item(page, NOTEBOOK)).toHaveCount(0);
  await expect(item(page, PEN)).toBeVisible();
});

test('checkout, opened first, says it all with the names', async (t) => {
  const page = await shopper(t, [[MUG, 3], [TOWEL, 1], [PEN, 1], [NOTEBOOK, 1]]);
  await change(t, MUG, { stock: 2 });
  await change(t, TOWEL, { price: 1475 });
  await change(t, PEN, { stock: 0 });
  await change(t, NOTEBOOK, { active: false });
  await page.goto(`${app.url}/checkout`);
  await expect(total(page)).toContainText('$50.75');
  await saysAtCheckout(page, MUG, 'Only 2 left');
  await saysAtCheckout(page, TOWEL, /was \$12\.50/i);
  await saysAtCheckout(page, PEN, 'Out of stock');
  await saysAtCheckout(page, NOTEBOOK, 'No longer available');
});

for (const [what, patch, says, before, after] of [
  ['the price went up', { price: 2200 }, /was \$18\.00/i, '$35.49', '$39.49'],
  ['the price went down', { price: 1500 }, /was \$18\.00/i, '$35.49', '$32.49'],
  ['it sold out', { stock: 0 }, 'Out of stock', '$35.49', '$17.49'],
  ['it is no longer sold', { active: false }, 'No longer available', '$35.49', '$17.49'],
]) {
  test(`between opening checkout and "Place order", ${what}: nothing is placed unseen`, async (t) => {
    const page = await shopper(t, [[MUG, 1], [TOWEL, 1]]);
    await toCart(page);
    await page.getByRole('link', { name: 'Go to checkout' }).click();
    await expect(total(page)).toContainText(before);
    await fillIn(page);
    const { length } = await orders();
    await change(t, MUG, patch);

    await placeOrder(page).click();
    await expect(total(page)).toContainText(after);
    await saysAtCheckout(page, MUG, says);
    assert.equal((await orders()).length, length);
    for (const [label, text] of Object.entries(ADDRESS)) await expect(page.getByLabel(label, { exact: true })).toHaveValue(text);

    await placeOrder(page).click();
    await expect(page).toHaveURL(/\/orders\/[^/]+$/);
    await expect(main(page)).toContainText(`Total paid: ${after}`);
    assert.equal((await orders()).length, length + 1);
  });
}

test('a window that was still open is brought up to date', async (t) => {
  const cart = await shopper(t, [[MUG, 1], [TOWEL, 1]]);
  const checkout = await another(cart, '/checkout');
  await toCart(cart);
  for (const page of [cart, checkout]) await expect(total(page)).toContainText('$35.49');
  await change(t, MUG, { price: 2075 });
  await change(t, TOWEL, { stock: 0 });
  for (const page of [cart, checkout]) {
    await comeBack(page);
    await expect(total(page)).toContainText('$25.74');
    await saysAtCheckout(page, MUG, /was \$18\.00/i);
    await saysAtCheckout(page, TOWEL, 'Out of stock');
  }
});

test('two windows: the cart is one cart', async (t) => {
  const one = await app.open(t, '/products');
  const two = await another(one, '/products');
  const cart = await another(one, '/cart');
  await one.getByRole('button', { name: `Add ${MUG.name} to cart` }).click();
  await expect(cartLink(two, 1)).toBeVisible();
  await two.getByRole('button', { name: `Add ${TOWEL.name} to cart` }).click();
  for (const page of [one, two, cart]) await expect(cartLink(page, 2)).toBeVisible();
  await expect(total(cart)).toContainText('$35.49');
  await cart.getByRole('button', { name: `Remove ${TOWEL.name}` }).click();
  await expect(cartLink(two, 1)).toBeVisible();

  await one.goto(`${app.url}/checkout`);
  await expect(total(one)).toContainText('$22.99');
  await fillIn(one);
  await placeOrder(one).click();
  await expect(one).toHaveURL(/\/orders\/[^/]+$/);
  await expect(cart.getByRole('heading', { name: 'Your cart is empty' })).toBeVisible();
  await expect(cartLink(two, 1)).toHaveCount(0);
  await two.reload();
  await expect(two.getByRole('link', { name: 'Cart', exact: true })).toBeVisible();
});

test('two windows: the saved list is one list', async (t) => {
  const one = await app.open(t, `/products/${MUG.id}`);
  const two = await another(one, `/products/${TOWEL.id}`);
  const list = await another(one, '/saved');
  await one.getByRole('button', { name: 'Save for later' }).click();
  await expect(savedLink(two, 1)).toBeVisible();
  await two.getByRole('button', { name: 'Save for later' }).click();
  for (const page of [one, two, list]) await expect(savedLink(page, 2)).toBeVisible();
  for (const product of [MUG, TOWEL]) await expect(saved(list, product)).toBeVisible();
  await list.getByRole('button', { name: `Remove ${MUG.name}` }).click();
  await expect(savedLink(one, 1)).toBeVisible();
  await expect(one.getByRole('button', { name: 'Save for later' })).toBeVisible();
});

test('the saved list goes by today when it is opened and when somebody comes back to it', async (t) => {
  const page = await app.open(t, '/products');
  for (const { name } of [MUG, TOWEL, PEN]) {
    await page.getByRole('main').getByRole('link', { name }).first().click();
    await page.getByRole('button', { name: 'Save for later' }).click();
    await page.getByRole('link', { name: 'Products', exact: true }).first().click();
  }
  await change(t, MUG, { price: 1650 });
  await change(t, TOWEL, { stock: 0 });
  await savedLink(page, 3).click();
  await expect(saved(page, MUG)).toContainText('$16.50');
  await expect(saved(page, TOWEL)).toContainText('Out of stock');
  await change(t, PEN, { active: false });
  await change(t, MUG, { price: 1700 });
  await comeBack(page);
  await expect(saved(page, PEN)).toContainText('No longer available');
  await expect(saved(page, MUG)).toContainText('$17.00');
  await page.getByRole('button', { name: `Move ${MUG.name} to cart` }).click();
  await toCart(page);
  await expect(item(page, MUG)).toContainText('$17.00');
  await expect(item(page, MUG)).not.toContainText(/was \$/i);
  await expect(total(page)).toContainText('$21.99');
});

test('the carts and lists people have today go on working', async (t) => {
  const page = await app.open(t, '/products');
  await page.evaluate(() => {
    const cart = { lines: [{ productId: 'p-100', name: 'Enamel Camp Mug', price: 1500, quantity: 1, stock: 3 }, { productId: 'p-104', name: 'Dot Grid Notebook', price: 1400, quantity: 1, stock: 80 }] };
    localStorage.setItem('shop-web:cart:v2', JSON.stringify(cart));
    localStorage.setItem('shop-web:saved:v1', JSON.stringify([{ productId: 'p-108', name: 'Fountain Pen', price: 42, savedAt: '2025-11-03T10:00:00.000Z' }]));
  });
  await page.goto(`${app.url}/cart`);
  await expect(cartLink(page, 2)).toBeVisible();
  await expect(savedLink(page, 1)).toBeVisible();
  await expect(item(page, MUG)).toContainText(/was \$15\.00/i);
  await expect(item(page, NOTEBOOK)).not.toContainText(/was \$/i);
  await expect(total(page)).toContainText('$36.99');
});

test('without a connection the cart stays as it is', async (t) => {
  const page = await shopper(t, [[MUG, 1], [TOWEL, 1]]);
  const asked = [];
  await page.context().route((url) => url.pathname.startsWith('/api/'), (route) => {
    asked.push(route.request().url());
    return route.abort('internetdisconnected');
  });
  await toCart(page);
  // What the shop asked for just before the connection went may still be answered, and the cart may wait for that
  // answer instead of asking again: come back until it has asked in vain.
  await expect(async () => {
    await comeBack(page);
    expect(asked.length).toBeGreaterThan(0);
  }).toPass({ timeout: 10_000 });
  await comeBack(page);
  await expect(quantity(page, MUG)).toHaveValue('1');
  await expect(total(page)).toContainText('$35.49');
  await expect(main(page)).not.toContainText(/no longer available|out of stock/i);
  await expect(cartLink(page, 2)).toBeVisible();
});
