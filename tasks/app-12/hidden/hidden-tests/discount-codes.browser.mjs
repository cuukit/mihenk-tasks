// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { expect, type, useApp } from './app.mjs';

const folder = mkdtempSync(path.join(tmpdir(), 'shop-clock-'));
const nowFile = path.join(folder, 'now');
after(() => rmSync(folder, { recursive: true, force: true }));

let now;
/** The time everywhere, on the server and in the browsers opened from then on; it stands still until it is set again. */
const itIs = (iso) => {
  now = iso;
  writeFileSync(nowFile, iso);
};
/** The same, for a page that is already open. */
const itBecomes = async (page, iso) => {
  itIs(iso);
  await page.context().clock.setFixedTime(iso);
};
const IN_MARCH = '2027-03-15T12:00:00Z';
itIs(IN_MARCH);

// The server stands in another time zone than the store, as the shoppers below do.
const app = useApp({
  env: { APP_NOW_FILE: nowFile, NODE_OPTIONS: `--import ${new URL('./clock.mjs', import.meta.url).href}`, TZ: 'America/Los_Angeles' },
});

const TOWEL = { id: 'p-101', name: 'Linen Tea Towel', price: 1250 };
const NOTEBOOK = { id: 'p-104', name: 'Dot Grid Notebook', price: 1400 };
const SOCKS = { id: 'p-114', name: '100% Wool Socks', price: 1600 };
const MUG = { id: 'p-100', name: 'Enamel Camp Mug', price: 1800 };
const HEADLAMP = { id: 'p-111', name: 'Trail Headlamp', price: 2999 };

const dollars = (cents) => `$${(cents / 100).toFixed(2)}`;
const main = (page) => page.getByRole('main');
const summary = (page) => page.getByRole('region', { name: 'Order summary' });
const codeField = (page) => page.getByRole('textbox', { name: /discount code/i });
const applyButton = (page) => page.getByRole('button', { name: /^apply\b/i });
const removeButton = (page) => page.getByRole('button', { name: /^remove (discount )?code\b/i });
const placeOrder = (page) => page.getByRole('button', { name: 'Place order' });
const totalRow = (page) => summary(page).getByRole('row', { name: /^Total/ });
const total = (page, cents) => expect(totalRow(page)).toContainText(dollars(cents));
const quantity = (page, { name }) => page.getByRole('spinbutton', { name: `Quantity for ${name}` });

/** A shopper on the cart page with these things in the cart: `[product, how many]`. */
async function cartWith(t, goods, options) {
  const page = await app.open(t, '/products', { now, ...options });
  for (const [{ name }, count] of goods) {
    for (let one = 0; one < count; one += 1) await page.getByRole('button', { name: `Add ${name} to cart` }).click();
  }
  await page.getByRole('link', { name: /^Cart, / }).click();
  await total(page, priceOf(goods).total);
  return page;
}

/** What goods cost: together, and with shipping, which is free over $50. No test here has goods for exactly that. */
function priceOf(goods, discount = 0) {
  const subtotal = goods.reduce((sum, [{ price }, count]) => sum + price * count, 0);
  return { subtotal, total: subtotal - discount + (subtotal > 5000 ? 0 : 499) };
}

async function applyCode(page, code) {
  await codeField(page).fill(code);
  await applyButton(page).click();
}

/** The summary has the code with what it takes off, and the total is lower by that. */
async function takesOff(page, code, goods, discount) {
  await total(page, priceOf(goods, discount).total);
  await expect(summary(page)).toContainText(code);
  await expect(summary(page)).toContainText(dollars(discount));
}

async function toCheckout(page, email = 'ada@example.com') {
  await page.getByRole('link', { name: 'Go to checkout' }).click();
  await page.getByLabel('Full name').fill('Ada Lovelace');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Address', { exact: true }).fill('12 Analytical Row');
  await page.getByLabel('City').fill('Springfield');
  await page.getByLabel('Postal code').fill('62704');
}

/** The order whose page this is, once the browser is there. */
async function orderOf(page) {
  await expect(page).toHaveURL(/\/orders\/[^/]+$/);
  await expect(page.getByRole('heading', { name: 'Thank you for your order' })).toBeVisible();
  return (await app.request('GET', `/api/orders/${page.url().split('/').at(-1)}`)).body;
}
const ordersOf = async (email) => (await app.request('GET', '/api/orders')).body.filter(({ customer }) => customer.email === email);

test('a code comes off in the cart and at checkout, and stays until it is removed', async (t) => {
  itIs(IN_MARCH);
  const goods = [[TOWEL, 2], [MUG, 1]];
  const page = await cartWith(t, goods);
  // As people type: small letters, a space behind it, Enter.
  await type(codeField(page), 'welcome10 ');
  await codeField(page).press('Enter');
  await takesOff(page, 'WELCOME10', goods, 430);

  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Products' }).click();
  await expect(page.getByText('14 products')).toBeVisible();
  await page.getByRole('link', { name: 'Cart, 3 items' }).click();
  await takesOff(page, 'WELCOME10', goods, 430);
  await page.reload();
  await takesOff(page, 'WELCOME10', goods, 430);
  await page.getByRole('link', { name: 'Go to checkout' }).click();
  await takesOff(page, 'WELCOME10', goods, 430);
  await page.reload();
  await takesOff(page, 'WELCOME10', goods, 430);

  await removeButton(page).click();
  await total(page, priceOf(goods).total);
  await page.reload();
  await total(page, priceOf(goods).total);
});

test('Enter in the field at checkout applies the code and leaves the order alone', async (t) => {
  itIs(IN_MARCH);
  const goods = [[MUG, 2]];
  const page = await cartWith(t, goods);
  await toCheckout(page, 'enter@example.com');
  await codeField(page).fill('THANKS5');
  await codeField(page).press('Enter');
  await takesOff(page, 'THANKS5', goods, 500);
  await expect(page).toHaveURL(`${app.url}/checkout`);
  await expect(page.getByLabel('Full name')).toHaveValue('Ada Lovelace');
  assert.deepEqual(await ordersOf('enter@example.com'), []);
});

test('there is one code: a good one replaces it, a bad one leaves it', async (t) => {
  itIs(IN_MARCH);
  const goods = [[HEADLAMP, 1], [MUG, 2]];
  const page = await cartWith(t, goods);
  await applyCode(page, 'WELCOME10');
  await takesOff(page, 'WELCOME10', goods, 660);
  await applyCode(page, 'THANKS5');
  await takesOff(page, 'THANKS5', goods, 500);

  for (const [code, says] of [
    ['summer', 'There is no code SUMMER'],
    ['AUTUMN10', 'AUTUMN10 ended on Nov 30, 2026'],
  ]) {
    await applyCode(page, code);
    await expect(main(page)).toContainText(says);
    await takesOff(page, 'THANKS5', goods, 500);
  }
  await page.reload();
  await takesOff(page, 'THANKS5', goods, 500);
});

test('a code takes off no more than the goods cost, and leaves shipping as it was', async (t) => {
  itIs(IN_MARCH);
  const small = await cartWith(t, [[NOTEBOOK, 1]]);
  await applyCode(small, 'GIFT20');
  await total(small, 499);
  await toCheckout(small);
  await placeOrder(small).click();
  const order = await orderOf(small);
  assert.deepEqual([order.discount, order.shipping, order.total], [1400, 499, 499]);

  // Goods for $54.00 travel free, also when $34.00 is paid for them.
  const large = await cartWith(t, [[MUG, 3]]);
  await applyCode(large, 'GIFT20');
  await total(large, 3400);
  await toCheckout(large);
  await placeOrder(large).click();
  const { shipping, total: paid } = await orderOf(large);
  assert.deepEqual([shipping, paid], [0, 3400]);
});

test('the discount follows the cart, and a code with too few goods holds nobody up', async (t) => {
  itIs(IN_MARCH);
  const page = await cartWith(t, [[TOWEL, 2]]);
  const waits = 'THANKS5 needs goods for $30.00 or more';
  await applyCode(page, 'THANKS5');
  await expect(summary(page)).toContainText(waits);
  await total(page, 2999);

  await quantity(page, TOWEL).fill('3');
  await takesOff(page, 'THANKS5', [[TOWEL, 3]], 500);
  await expect(summary(page)).not.toContainText(waits);
  await quantity(page, TOWEL).fill('2');
  await expect(summary(page)).toContainText(waits);
  await total(page, 2999);
  await page.reload();
  await expect(summary(page)).toContainText(waits);
  await total(page, 2999);

  await toCheckout(page);
  await total(page, 2999);
  await placeOrder(page).click();
  const order = await orderOf(page);
  assert.deepEqual([order.discount, order.total], [0, 2999]);
});

test('goods for exactly the smallest amount are enough', async (t) => {
  itIs(IN_MARCH);
  const goods = [[NOTEBOOK, 1], [SOCKS, 1]];
  const page = await cartWith(t, goods);
  await applyCode(page, 'THANKS5');
  await takesOff(page, 'THANKS5', goods, 500);
});

for (const [goods, code, discount] of [
  // 15% of $42.49 is $6.3735; of each item by itself, rounded, it would be a cent more.
  [[[TOWEL, 1], [HEADLAMP, 1]], 'SPRING15', 637],
  // 15% of $37.50 is $5.625.
  [[[TOWEL, 3]], 'SPRING15', 563],
  // Shared out and rounded item by item, these $5.00 become $4.99 and $5.01.
  [[[TOWEL, 1], [NOTEBOOK, 1], [MUG, 1]], 'THANKS5', 500],
  [[[TOWEL, 2], [SOCKS, 1], [MUG, 1]], 'THANKS5', 500],
]) {
  test(`${code} on ${goods.map(([{ name }, count]) => `${count} ${name}`).join(', ')}: what is shown is what is paid, item by item`, async (t) => {
    itIs(IN_MARCH);
    const page = await cartWith(t, goods);
    await applyCode(page, code);
    await takesOff(page, code, goods, discount);
    await toCheckout(page);
    await takesOff(page, code, goods, discount);
    await placeOrder(page).click();
    const order = await orderOf(page);
    const { subtotal, total: paid } = priceOf(goods, discount);
    assert.deepEqual([order.subtotal, order.discount, order.total], [subtotal, discount, paid]);

    await expect(main(page)).toContainText(code);
    await expect(main(page)).toContainText(dollars(discount));
    await expect(main(page)).toContainText(`Total paid: ${dollars(paid)}`);
    let sum = 0;
    for (const [{ name, price }, count] of goods) {
      const item = main(page).getByRole('listitem').filter({ hasText: name });
      await expect(item).toHaveText(/paid:? *\$\d/i);
      const cents = Math.round(Number(/paid:? *\$([\d,]+\.\d\d)/i.exec(await item.textContent())[1].replace(',', '')) * 100);
      const share = price * count - (discount * price * count) / subtotal;
      assert.ok(Math.abs(cents - share) <= 2, `${name}: ${cents} cents paid, its share is ${share}`);
      sum += cents;
    }
    assert.equal(sum, subtotal - discount, 'the items add up to the goods minus the discount');
  });
}

test('a code counts on its first and its last day, by the day in the store', async (t) => {
  const goods = [[MUG, 1]];
  for (const [when, timezoneId, says] of [
    ['2027-02-28T23:30:00Z', 'Asia/Tokyo', 'SPRING15 starts on Mar 1, 2027'], // March 1 where the shopper is
    ['2027-03-01T00:30:00Z', 'America/Los_Angeles', null], // still February there
    ['2027-03-31T23:30:00Z', 'Asia/Tokyo', null], // already April there
    ['2027-04-01T00:30:00Z', 'America/Los_Angeles', 'SPRING15 ended on Mar 31, 2027'], // still March there
  ]) {
    itIs(when);
    const page = await cartWith(t, goods, { timezoneId });
    await applyCode(page, 'SPRING15');
    if (says) {
      await expect(main(page)).toContainText(says);
      await total(page, priceOf(goods).total);
      continue;
    }
    await takesOff(page, 'SPRING15', goods, 270);
    await toCheckout(page);
    await placeOrder(page).click();
    const order = await orderOf(page);
    assert.deepEqual([when, order.discount, order.total], [when, 270, priceOf(goods, 270).total]);
  }
});

test('a code that ended since is off the next day', async (t) => {
  itIs('2027-03-31T20:00:00Z');
  const goods = [[MUG, 1]];
  const page = await cartWith(t, goods);
  await applyCode(page, 'SPRING15');
  await takesOff(page, 'SPRING15', goods, 270);

  await itBecomes(page, '2027-04-01T08:00:00Z');
  await page.reload();
  await total(page, priceOf(goods).total);
});

test('a code that ends while the form is being filled in does not change the price unseen', async (t) => {
  itIs('2027-03-31T23:50:00Z');
  const goods = [[MUG, 1]];
  const full = priceOf(goods).total;
  const page = await cartWith(t, goods);
  await applyCode(page, 'SPRING15');
  await toCheckout(page, 'midnight@example.com');
  await takesOff(page, 'SPRING15', goods, 270);

  await itBecomes(page, '2027-04-01T00:10:00Z');
  // A page that watches the clock may have changed its total by itself; then that is the price people saw.
  const seen = await totalRow(page).textContent();
  await placeOrder(page).click();
  if (!seen.includes(dollars(full))) {
    await expect(main(page)).toContainText(/ended/i);
    await total(page, full);
    assert.deepEqual(await ordersOf('midnight@example.com'), [], 'nothing is ordered at a price nobody has seen');
    await placeOrder(page).click();
  }
  const order = await orderOf(page);
  assert.deepEqual([order.discount, order.total], [0, full]);
  assert.equal((await ordersOf('midnight@example.com')).length, 1);
});

test('the next cart starts without a code', async (t) => {
  itIs(IN_MARCH);
  const page = await cartWith(t, [[MUG, 1]]);
  await applyCode(page, 'WELCOME10');
  await takesOff(page, 'WELCOME10', [[MUG, 1]], 180);
  await toCheckout(page);
  await placeOrder(page).click();
  assert.equal((await orderOf(page)).total, 2119);

  await page.getByRole('link', { name: 'Continue shopping' }).click();
  await page.getByRole('button', { name: `Add ${TOWEL.name} to cart` }).click();
  await page.getByRole('link', { name: 'Cart, 1 item' }).click();
  await total(page, 1749);
  await page.reload();
  await total(page, 1749);
});

test('the back office and its export show the code and the amount', async (t) => {
  itIs(IN_MARCH);
  const goods = [[TOWEL, 1], [HEADLAMP, 1]];
  const placed = [];
  for (const code of ['SPRING15', null]) {
    const page = await cartWith(t, goods);
    if (code) {
      await applyCode(page, code);
      await takesOff(page, code, goods, 637);
    }
    await toCheckout(page);
    await placeOrder(page).click();
    placed.push(await orderOf(page));
    if (!code) continue;
    await page.getByRole('link', { name: 'See all your orders' }).click();
    await expect(page.getByRole('row').filter({ hasText: `#${placed[0].number}` })).toContainText('$41.11');
  }
  const [withCode, without] = placed;

  const page = await app.open(t, '/admin/orders', { now });
  await expect(page.getByRole('columnheader', { name: 'Discount' })).toBeVisible();
  const headers = await page.getByRole('columnheader').allTextContents();
  const cell = ({ number }, header) => page.getByRole('row').filter({ hasText: `#${number}` }).getByRole('cell').nth(headers.indexOf(header));
  await expect(cell(withCode, 'Discount')).toContainText('SPRING15');
  await expect(cell(withCode, 'Discount')).toContainText('$6.37');
  await expect(cell(withCode, 'Total')).toHaveText('$41.11');
  await expect(cell(without, 'Discount')).not.toContainText('SPRING15');
  await expect(cell(without, 'Total')).toHaveText('$47.48');

  await page.getByRole('button', { name: 'Export CSV' }).click();
  const [columns, ...rows] = (await page.getByRole('textbox', { name: 'CSV' }).inputValue()).trim().split(/\r?\n/).map((line) => line.split(','));
  const exported = ({ number }) => {
    const row = rows.find(([order]) => order === number);
    return ['subtotal', 'discount', 'total', 'discount_code'].map((column) => row[columns.indexOf(column)]);
  };
  assert.deepEqual(exported(withCode), ['42.49', '6.37', '41.11', 'SPRING15']);
  assert.deepEqual(exported(without), ['42.49', '0.00', '47.48', '']);
  assert.equal(columns.at(-1), 'discount_code');
});
