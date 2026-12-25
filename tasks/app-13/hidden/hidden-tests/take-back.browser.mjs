// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { expect, useApp } from './app.mjs';

const app = useApp();

const TOWEL = { id: 'p-101', name: 'Linen Tea Towel' };
const NOTEBOOK = { id: 'p-104', name: 'Dot Grid Notebook' };
const MUG = { id: 'p-100', name: 'Enamel Camp Mug' };
const PEN = { id: 'p-108', name: 'Fountain Pen' };
const LANTERN = { id: 'p-109', name: 'Paper Lantern' };
const HEADLAMP = { id: 'p-111', name: 'Trail Headlamp' };

const dollars = (cents) => `$${(cents / 100).toFixed(2)}`;
const cents = (text) => Math.round(Number(text.replace(/[$,]/g, '')) * 100);
const main = (page) => page.getByRole('main');
const get = async (address) => (await app.request('GET', address)).body;
const stockOf = async ({ id }) => (await get(`/api/products/${id}`)).stock;

/** An order for `[product, how many]`, as the shop places it, moved along to `status`. */
async function order(goods, { status = 'delivered', promoCode } = {}) {
  const customer = { fullName: 'Ada Lovelace', email: 'ada@example.com', address: '12 Analytical Row', city: 'Springfield', postalCode: '62704', country: 'US' };
  const lines = goods.map(([{ id }, quantity]) => ({ productId: id, quantity }));
  const { body } = await app.request('POST', '/api/orders', { body: { customer, lines, ...(promoCode && { promoCode }) } });
  for (const step of ['shipped', 'delivered']) {
    if (status === 'placed') break;
    assert.equal((await app.request('PATCH', `/api/orders/${body.id}`, { body: { status: step } })).status, 200);
    if (status === step) break;
  }
  return body;
}

const row = (page, { number }) => page.getByRole('row').filter({ hasText: `#${number}` });
/** The order's cell under this heading of the table. */
async function cell(page, placed, heading) {
  await expect(row(page, placed)).toBeVisible();
  const headings = await page.getByRole('columnheader').allTextContents();
  return row(page, placed).getByRole('cell').nth(headings.indexOf(heading));
}
const statusFilter = (page) => page.getByLabel('Status', { exact: true });

const takeBack = (page, placed, options) =>
  row(page, placed)
    .getByRole('button', { name: /take back items/i, ...options })
    .or(row(page, placed).getByRole('link', { name: /take back items/i }));
const cannotTakeBack = (page, placed) => expect(takeBack(page, placed, { disabled: false })).toHaveCount(0);
const record = (page) => page.getByRole('button', { name: /^record return/i });
const howMany = (page, { name }) =>
  page.getByRole('spinbutton', { name }).or(page.getByRole('textbox', { name })).or(page.getByRole('combobox', { name }));

/** Manage orders with "Take back items" open for this order; the counts are filled in with `fill`. */
async function openTakeBack(t, placed) {
  const page = await app.open(t, '/admin/orders');
  await takeBack(page, placed).click();
  await expect(record(page)).toBeVisible();
  return page;
}

async function fill(page, came) {
  for (const [product, count] of came) {
    const field = howMany(page, product);
    if ((await field.evaluate((element) => element.tagName)) === 'SELECT') await field.selectOption(String(count));
    else await field.fill(String(count));
  }
}

/** What the page says will be refunded, in cents, once it is within `spread` of `about`. */
async function refundShown(page, about, spread) {
  let shown;
  await expect(async () => {
    const said = /\bRefund:?\s*\$([\d,]+\.\d\d)/.exec(await page.locator('body').innerText());
    assert.ok(said, 'the page says what will be refunded');
    shown = cents(said[1]);
    assert.ok(Math.abs(shown - about) <= spread, `the refund shown is ${shown} cents, about ${about} were paid`);
  }).toPass({ timeout: 10_000 });
  return shown;
}

/** Takes these items back, in a window of its own, and gives the refund that was shown for them. */
async function comesBack(t, placed, came, about, spread) {
  const [[product, count]] = came;
  const before = await stockOf(product);
  const page = await openTakeBack(t, placed);
  await fill(page, came);
  const refund = await refundShown(page, about, spread);
  await record(page).click();
  await expect.poll(() => stockOf(product), { message: `${count} ${product.name} are in stock again` }).toBe(before + count);
  return refund;
}

test('some of an order comes back, then the rest', async (t) => {
  const stock = { towel: await stockOf(TOWEL), mug: await stockOf(MUG) };
  const placed = await order([[TOWEL, 5], [MUG, 1]]);
  // What people paid counts, whatever the price is by now.
  await app.request('PATCH', `/api/products/${TOWEL.id}`, { body: { price: 1990 } });
  t.after(() => app.request('PATCH', `/api/products/${TOWEL.id}`, { body: { price: 1250 } }));

  const page = await openTakeBack(t, placed);
  await fill(page, [[TOWEL, 2]]);
  await refundShown(page, 2500, 0);
  await record(page).click();

  await expect.poll(() => stockOf(TOWEL)).toBe(stock.towel - 3);
  assert.equal(await stockOf(MUG), stock.mug - 1);
  const list = await app.open(t, '/admin/orders');
  await expect(await cell(list, placed, 'Status')).toHaveText('Partly returned');
  await expect(await cell(list, placed, 'Items')).toHaveText(/^4\b/);
  await expect(await cell(list, placed, 'Total')).toContainText('$55.50');

  await comesBack(t, placed, [[TOWEL, 3], [MUG, 1]], 5550, 0);
  await list.reload();
  await expect(await cell(list, placed, 'Status')).toHaveText('Returned');
  await expect(await cell(list, placed, 'Items')).toHaveText(/^0\b/);
  await expect(await cell(list, placed, 'Total')).toContainText('$0.00');
  await cannotTakeBack(list, placed);
  assert.deepEqual([await stockOf(TOWEL), await stockOf(MUG)], [stock.towel, stock.mug]);
});

test('the list on the same page follows', async (t) => {
  const before = await stockOf(NOTEBOOK);
  const placed = await order([[NOTEBOOK, 3]]);
  const page = await openTakeBack(t, placed);
  await fill(page, [[NOTEBOOK, 1]]);
  await record(page).click();
  await expect.poll(() => stockOf(NOTEBOOK)).toBe(before - 2);
  // Taking back may be a page of its own, which leads back to the list or stays where it is.
  await expect(async () => {
    if (!(await row(page, placed).isVisible())) await page.getByRole('link', { name: 'Manage orders' }).click({ timeout: 1000 });
    await expect(row(page, placed)).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 10_000 });
  await expect(await cell(page, placed, 'Status')).toHaveText('Partly returned');
  await expect(await cell(page, placed, 'Items')).toHaveText(/^2\b/);
});

test('only what was delivered can be taken back', async (t) => {
  const [waiting, underway, delivered] = [await order([[MUG, 1]], { status: 'placed' }), await order([[MUG, 1]], { status: 'shipped' }), await order([[MUG, 1]])];
  const page = await app.open(t, '/admin/orders');
  await expect(takeBack(page, delivered)).toBeEnabled();
  await cannotTakeBack(page, waiting);
  await cannotTakeBack(page, underway);
});

test('no more comes back than was bought, all parcels together', async (t) => {
  const before = await stockOf(PEN);
  const placed = await order([[PEN, 3]]);
  await comesBack(t, placed, [[PEN, 2]], 7600, 0);
  assert.equal(await stockOf(PEN), before - 1);

  const page = await openTakeBack(t, placed);
  if ((await howMany(page, PEN).getByRole('option').count()) > 0) {
    // A list to choose from: it just doesn't have the number.
    assert.ok(!(await howMany(page, PEN).getByRole('option').allTextContents()).includes('2'));
  } else await howMany(page, PEN).fill('2');
  // Put right as it is typed, or refused when it is recorded: both keep the third pen the last one.
  if (await record(page).isEnabled()) await record(page).click();
  const list = await app.open(t, '/admin/orders');
  await expect(await cell(list, placed, 'Items')).toHaveText(/^[01]\b/);
  assert.ok((await stockOf(PEN)) <= before, 'no pen comes back that was not bought');
});

test('one parcel is not taken back twice', async (t) => {
  const before = await stockOf(LANTERN);
  const placed = await order([[LANTERN, 4]]);
  const mine = await openTakeBack(t, placed);
  const colleague = await openTakeBack(t, placed);
  for (const page of [mine, colleague]) {
    await fill(page, [[LANTERN, 1]]);
    await refundShown(page, 2200, 0);
  }
  await record(colleague).click();
  await expect.poll(() => stockOf(LANTERN)).toBe(before - 3);

  await record(mine).click();
  await expect(mine.locator('body')).toContainText('This order has changed');
  assert.equal(await stockOf(LANTERN), before - 3);
  const list = await app.open(t, '/admin/orders');
  await expect(await cell(list, placed, 'Items')).toHaveText(/^3\b/);
  await expect(await cell(list, placed, 'Total')).toContainText('$66.00');
});

for (const { goods, prices, parcels } of [
  // $39.16 of goods, $35.24 paid for them: a headlamp is $11.996 and the towel $11.249.
  { goods: [[HEADLAMP, 2], [TOWEL, 1]], prices: [1333, 1250], parcels: [[[HEADLAMP, 1]], [[TOWEL, 1]], [[HEADLAMP, 1]]] },
  // $109.31, $98.38 paid: the headlamps are $11.997 each, the notebooks $12.60.
  { goods: [[HEADLAMP, 7], [NOTEBOOK, 1]], prices: [1333, 1600], parcels: [[[HEADLAMP, 3]], [[HEADLAMP, 1]], [[HEADLAMP, 2], [NOTEBOOK, 1]], [[HEADLAMP, 1]]] },
]) {
  test(`with a discount, ${parcels.length} parcels are refunded what was paid, to the cent`, async (t) => {
    for (const [i, [{ id }]] of goods.entries()) {
      const { price } = await get(`/api/products/${id}`);
      await app.request('PATCH', `/api/products/${id}`, { body: { price: prices[i] } });
      t.after(() => app.request('PATCH', `/api/products/${id}`, { body: { price } }));
    }
    const placed = await order(goods, { promoCode: 'WELCOME10' });
    assert.ok(placed.discount > 0);
    const paidShare = (placed.subtotal - placed.discount) / placed.subtotal;
    let refunded = 0;
    for (const parcel of parcels) {
      const price = parcel.reduce((sum, [product, count]) => sum + prices[goods.findIndex(([one]) => one === product)] * count, 0);
      // Which parcel gets the odd cents is open; only the sum is not.
      const cent = parcel.reduce((sum, [, count]) => sum + count, 1);
      refunded += await comesBack(t, placed, parcel, price * paidShare, cent);
      const list = await app.open(t, '/admin/orders');
      await expect(await cell(list, placed, 'Total')).toContainText(dollars(placed.total - refunded));
    }
    assert.equal(refunded, placed.subtotal - placed.discount);
    const page = await app.open(t, `/orders/${placed.id}`);
    await expect(main(page)).toContainText(`Refunded: ${dollars(placed.subtotal - placed.discount)}`);
    await expect(main(page)).toContainText(`Total paid: ${dollars(placed.total)}`);
  });
}

test('the customer sees what came back', async (t) => {
  const page = await app.open(t, '/products');
  for (const { name } of [TOWEL, TOWEL, MUG]) await page.getByRole('button', { name: `Add ${name} to cart` }).click();
  await page.getByRole('link', { name: 'Cart, 3 items' }).click();
  await page.getByRole('link', { name: 'Go to checkout' }).click();
  for (const [label, text] of [['Full name', 'Grace Hopper'], ['Email', 'grace@example.com'], ['Address', '1 Navy Yard'], ['City', 'Arlington'], ['Postal code', '22201']]) {
    await page.getByLabel(label, { exact: true }).fill(text);
  }
  await page.getByRole('button', { name: 'Place order' }).click();
  await expect(page).toHaveURL(/\/orders\/[^/]+$/);
  const placed = await get(`/api/orders/${page.url().split('/').at(-1)}`);
  for (const status of ['shipped', 'delivered']) await app.request('PATCH', `/api/orders/${placed.id}`, { body: { status } });
  const orderPage = page.url();
  const item = (name) => main(page).getByRole('listitem').filter({ hasText: name });

  await comesBack(t, placed, [[TOWEL, 1]], 1250, 0);
  await page.goto(orderPage);
  await expect(main(page)).toContainText('Refunded: $12.50');
  await expect(main(page)).toContainText('Total paid: $47.99');
  await expect(item(TOWEL.name)).toContainText('1 returned');
  await expect(item(MUG.name)).not.toContainText(/[1-9] returned/);
  await expect(main(page)).toContainText('You can return items until');
  await page.getByRole('link', { name: 'See all your orders' }).click();
  await expect(await cell(page, placed, 'Status')).toHaveText('Partly returned');
  await expect(await cell(page, placed, 'Items')).toHaveText(/^2\b/);
  await expect(await cell(page, placed, 'Total')).toContainText('$35.49');
  await expect(row(page, placed).getByRole('link', { name: /return/i })).toBeVisible();

  await comesBack(t, placed, [[TOWEL, 1], [MUG, 1]], 3050, 0);
  await page.reload();
  await expect(await cell(page, placed, 'Status')).toHaveText('Returned');
  await expect(await cell(page, placed, 'Items')).toHaveText(/^0\b/);
  // Shipping is not given back.
  await expect(await cell(page, placed, 'Total')).toContainText('$4.99');
  await expect(await cell(page, placed, 'Return by')).not.toContainText(/\d/);
  await expect(row(page, placed).getByRole('link', { name: /return/i })).toHaveCount(0);
  await page.goto(orderPage);
  await expect(main(page)).toContainText('Refunded: $43.00');
  await expect(item(TOWEL.name)).toContainText('2 returned');
  await expect(main(page)).not.toContainText('You can return items until');
});

test('the status list and the export know the two', async (t) => {
  const untouched = await order([[MUG, 2]]);
  const partly = await order([[MUG, 2], [PEN, 1]], { promoCode: 'WELCOME10' });
  const returned = await order([[MUG, 1]]);
  await comesBack(t, partly, [[PEN, 1]], 3420, 0);
  await comesBack(t, returned, [[MUG, 1]], 1800, 0);

  const page = await app.open(t, '/admin/orders');
  await expect(row(page, untouched)).toBeVisible();
  assert.deepEqual((await statusFilter(page).getByRole('option').allTextContents()).slice(-2).sort(), ['Partly returned', 'Returned']);
  for (const [label, shown] of [['Delivered', untouched], ['Partly returned', partly], ['Returned', returned]]) {
    await statusFilter(page).selectOption({ label });
    for (const one of [untouched, partly, returned]) await expect(row(page, one)).toHaveCount(one === shown ? 1 : 0);
  }

  await statusFilter(page).selectOption({ label: 'All statuses' });
  await page.getByRole('button', { name: 'Export CSV' }).click();
  const [columns, ...rows] = (await page.getByRole('textbox', { name: 'CSV' }).inputValue()).trim().split(/\r?\n/).map((line) => line.split(','));
  assert.deepEqual(columns.slice(-2), ['items_returned', 'refunded']);
  const exported = ({ number }) => {
    const line = rows.find(([one]) => one === number);
    return Object.fromEntries(columns.map((column, i) => [column, line[i]]));
  };
  const sold = ({ items, subtotal, discount, shipping, total }) => [items, subtotal, discount, shipping, total];
  const back = ({ status, items_returned: items, refunded }) => [status, items, refunded];
  assert.deepEqual(sold(exported(partly)), ['3', '74.00', '7.40', '0.00', '66.60']);
  assert.deepEqual(back(exported(partly)), ['partly_returned', '1', '34.20']);
  assert.match(exported(partly).return_by, /^\d{4}-\d\d-\d\d$/);
  assert.deepEqual(sold(exported(returned)), ['1', '18.00', '0.00', '4.99', '22.99']);
  assert.deepEqual(back(exported(returned)), ['returned', '1', '18.00']);
  assert.equal(exported(returned).return_by, '');
  assert.deepEqual(back(exported(untouched)), ['delivered', '0', '0.00']);
});
