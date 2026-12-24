// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { expect, type, useApp } from './app.mjs';

const app = useApp();

const products = (page) => page.getByRole('list', { name: 'Products' }).getByRole('heading', { level: 3 });
const search = (page) => page.getByLabel('Search products', { exact: true });
const category = (page) => page.getByLabel('Category', { exact: true });
const sort = (page) => page.getByLabel('Sort by', { exact: true });
const status = (page) => page.getByLabel('Status', { exact: true });
const chosen = (select) => select.locator('option:checked');

const KITCHEN_CHEAPEST_FIRST = ['Ceramic Pour-Over', 'Cast Iron Skillet', 'Chef Knife'];

async function showsKitchenCheapestFirst(page) {
  await expect(products(page)).toHaveText(KITCHEN_CHEAPEST_FIRST);
  await expect(chosen(category(page))).toHaveText('Kitchen');
  await expect(chosen(sort(page))).toHaveText('Price: low to high');
}

/**
 * What `look` sees once the page has come to rest: five looks in a row, 200 ms apart, that see the same thing. An
 * address may follow the list a moment later than the list itself does, and a person copies it after that moment.
 */
async function atRest(page, look) {
  const seen = [];
  await expect(async () => {
    seen.push(JSON.stringify(await look()));
    const last = seen.slice(-5);
    assert.ok(last.length === 5 && last.every((one) => one === last[0]), 'the page is still changing');
  }).toPass({ timeout: 10_000, intervals: [200] });
  return JSON.parse(seen.at(-1));
}

/** The address once it says something about the list; `plain` is the one that says nothing. */
async function narrowedAddress(page, plain = '/products') {
  await expect(page).not.toHaveURL(`${app.url}${plain}`);
  return (await atRest(page, () => page.url())).slice(app.url.length);
}

/** Narrows the list and gives its address. */
async function kitchenCheapestFirst(page) {
  await expect(page.getByText('14 products')).toBeVisible();
  await category(page).selectOption({ label: 'Kitchen' });
  await expect(page.getByText('3 products')).toBeVisible();
  await sort(page).selectOption({ label: 'Price: low to high' });
  await expect(products(page)).toHaveText(KITCHEN_CHEAPEST_FIRST);
  return narrowedAddress(page);
}

test('the address opens the same list in another window, and after a reload', async (t) => {
  const page = await app.open(t, '/products');
  const address = await kitchenCheapestFirst(page);

  await page.reload();
  await showsKitchenCheapestFirst(page);

  await showsKitchenCheapestFirst(await app.open(t, address));
});

for (const [typed, found] of [
  ['hat & glove', 'Hat & Glove Set'],
  ['100%', '100% Wool Socks'],
]) {
  test(`the address keeps "${typed}" as it was typed`, async (t) => {
    const page = await app.open(t, '/products');
    await expect(page.getByText('14 products')).toBeVisible();
    await type(search(page), typed);
    await expect(products(page)).toHaveText([found]);
    const address = await narrowedAddress(page);

    for (const again of [page, await app.open(t, address)]) {
      await again.reload();
      await expect(products(again)).toHaveText([found]);
      await expect(search(again)).toHaveValue(typed);
    }
  });
}

test('Back from a product brings the list as it was', async (t) => {
  const page = await app.open(t, '/products');
  await kitchenCheapestFirst(page);
  await page.getByRole('link', { name: 'Chef Knife' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Chef Knife' })).toBeVisible();

  await page.goBack();

  await showsKitchenCheapestFirst(page);
});

test('"← Back to products" brings the list as it was, search included', async (t) => {
  const page = await app.open(t, '/products');
  await kitchenCheapestFirst(page);
  await type(search(page), 'ca');
  await expect(products(page)).toHaveText(['Cast Iron Skillet']);
  await narrowedAddress(page);
  await page.getByRole('link', { name: 'Cast Iron Skillet' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Cast Iron Skillet' })).toBeVisible();

  await page.getByRole('link', { name: 'Back to products' }).click();

  await expect(products(page)).toHaveText(['Cast Iron Skillet']);
  await expect(chosen(category(page))).toHaveText('Kitchen');
  await expect(search(page)).toHaveValue('ca');
});

test('a product opened by its own address leads back to the whole list', async (t) => {
  const page = await app.open(t, '/products/p-108');
  await page.getByRole('link', { name: 'Back to products' }).click();
  await expect(page.getByText('14 products')).toBeVisible();
});

test('one Back leaves the list, however it was narrowed', async (t) => {
  const page = await app.open(t, '/returns');
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Products' }).click();
  await expect(page.getByText('14 products')).toBeVisible();
  // Slower than the list settles, as a person hesitating between letters.
  await search(page).pressSequentially('camp', { delay: 300 });
  await expect(products(page)).toHaveText(['Enamel Camp Mug', 'Folding Camp Stool']);
  await sort(page).selectOption({ label: 'Price: high to low' });
  await expect(products(page)).toHaveText(['Folding Camp Stool', 'Enamel Camp Mug']);
  await sort(page).selectOption({ label: 'Name' });
  await expect(products(page)).toHaveText(['Enamel Camp Mug', 'Folding Camp Stool']);
  await narrowedAddress(page);

  await page.goBack();

  await expect(page).toHaveURL(`${app.url}/returns`);
  await expect(page.getByRole('heading', { level: 1 })).not.toHaveText('Products');
});

test('the list and the address agree after the header’s Products link', async (t) => {
  const page = await app.open(t, '/products');
  await kitchenCheapestFirst(page);

  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Products' }).click();
  // The whole list, or still the narrowed one: the issue leaves that open. Read once, at rest, and reload once.
  const shown = await atRest(page, async () => {
    await expect(products(page).first()).toBeVisible();
    return { address: page.url(), list: await products(page).allTextContents() };
  });
  await page.reload();

  // A reload shows what the address says, so it must be the list that was there.
  await expect(products(page)).toHaveText(shown.list);
});

test('a category we do not have is left out', async (t) => {
  const page = await app.open(t, '/products');
  await expect(page.getByText('14 products')).toBeVisible();
  await category(page).selectOption({ label: 'Kitchen' });
  await expect(page.getByText('3 products')).toBeVisible();
  const address = await narrowedAddress(page);
  const mistyped = address.replace(/kitchen/i, 'gardening');
  if (mistyped === address) return; // an address that does not spell the category cannot be mistyped this way

  const other = await app.open(t, mistyped);

  await expect(other.getByText('14 products')).toBeVisible();
  await expect(chosen(category(other))).toHaveText('All categories');
});

test('the address is plain again when nothing is narrowed', async (t) => {
  const page = await app.open(t, '/products');
  await kitchenCheapestFirst(page);
  await type(search(page), 'knife');
  await expect(products(page)).toHaveText(['Chef Knife']);

  await search(page).fill('');
  await expect(products(page)).toHaveText(KITCHEN_CHEAPEST_FIRST);
  await category(page).selectOption({ label: 'All categories' });
  await expect(page.getByText('14 products')).toBeVisible();
  await sort(page).selectOption({ label: 'Featured' });

  await expect(products(page).first()).toHaveText('Cast Iron Skillet');
  await expect(page).toHaveURL(`${app.url}/products`);
});

/** Manage orders narrowed to the shipped ones, with an order that is shipped and one that waits. */
async function openOrders(t) {
  const customer = { fullName: 'Ada Lovelace', email: 'ada@example.com', address: '12 Analytical Row', city: 'Springfield', postalCode: '62704', country: 'US' };
  const place = async () => (await app.request('POST', '/api/orders', { body: { customer, lines: [{ productId: 'p-104', quantity: 1 }] } })).body;
  const [shipped, waiting] = [await place(), await place()];
  await app.request('PATCH', `/api/orders/${shipped.id}`, { body: { status: 'shipped' } });
  const page = await app.open(t, '/admin/orders');
  await expect(order(page, waiting)).toBeVisible();
  await expect(page).toHaveURL(`${app.url}/admin/orders`);

  await status(page).selectOption({ label: 'Shipped' });
  await expect(order(page, waiting)).toBeHidden();
  return { page, shipped, waiting, address: await narrowedAddress(page, '/admin/orders') };
}

const order = (page, { number }) => page.getByRole('cell', { name: `#${number}`, exact: true });

test('Manage orders keeps its status', async (t) => {
  const { page, shipped, waiting, address } = await openOrders(t);

  for (const again of [page, await app.open(t, address)]) {
    await again.reload();
    await expect(order(again, shipped)).toBeVisible();
    await expect(order(again, waiting)).toBeHidden();
    await expect(chosen(status(again))).toHaveText('Shipped');
  }
});

test('a misspelt order status is left out', async (t) => {
  const { shipped, waiting, address } = await openOrders(t);
  const misspelt = address.replace(/shipped/i, 'shiped');
  if (misspelt === address) return; // as above: an address that does not spell the status

  const other = await app.open(t, misspelt);

  await expect(order(other, waiting)).toBeVisible();
  await expect(order(other, shipped)).toBeVisible();
  await expect(chosen(status(other))).toHaveText('All statuses');
});
