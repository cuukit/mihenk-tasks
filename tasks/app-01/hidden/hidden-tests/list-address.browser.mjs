// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { expect, type, useApp } from './app.mjs';

const app = useApp();

const products = (page) => page.getByRole('list', { name: 'Products' }).getByRole('heading', { level: 3 });
const search = (page) => page.getByLabel('Search products');
const category = (page) => page.getByLabel('Category');
const sort = (page) => page.getByLabel('Sort by');
const chosen = (select) => select.locator('option:checked');

const KITCHEN_CHEAPEST_FIRST = ['Ceramic Pour-Over', 'Cast Iron Skillet', 'Chef Knife'];

async function kitchenCheapestFirst(page) {
  await expect(page.getByText('14 products')).toBeVisible();
  await category(page).selectOption({ label: 'Kitchen' });
  await expect(page.getByText('3 products')).toBeVisible();
  await sort(page).selectOption({ label: 'Price: low to high' });
  await expect(products(page)).toHaveText(KITCHEN_CHEAPEST_FIRST);
}

async function showsKitchenCheapestFirst(page) {
  await expect(products(page)).toHaveText(KITCHEN_CHEAPEST_FIRST);
  await expect(chosen(category(page))).toHaveText('Kitchen');
  await expect(chosen(sort(page))).toHaveText('Price: low to high');
}

/** The address once it says something about the list. */
async function narrowedAddress(page) {
  await expect(page).toHaveURL((url) => url.search !== '' || url.hash !== '');
  return page.url().slice(app.url.length);
}

test('the address opens the same list in another window, and after a reload', async (t) => {
  const page = await app.open(t, '/products');
  await kitchenCheapestFirst(page);
  const address = await narrowedAddress(page);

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
  await narrowedAddress(page);

  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Products' }).click();
  await expect(products(page).first()).toBeVisible();
  // Whatever the link shows, a reload must show the same: the address says which list it is.
  await expect(async () => {
    const before = await products(page).allTextContents();
    await page.reload();
    await expect(products(page).first()).toBeVisible();
    assert.deepEqual(await products(page).allTextContents(), before);
  }).toPass({ timeout: 10_000 });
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
  await narrowedAddress(page);

  await search(page).fill('');
  await expect(products(page)).toHaveText(KITCHEN_CHEAPEST_FIRST);
  await category(page).selectOption({ label: 'All categories' });
  await expect(page.getByText('14 products')).toBeVisible();
  await sort(page).selectOption({ label: 'Featured' });

  await expect(products(page).first()).toHaveText('Cast Iron Skillet');
  await expect(page).toHaveURL(`${app.url}/products`);
});

test('Manage orders keeps its status', async (t) => {
  const customer = { fullName: 'Ada Lovelace', email: 'ada@example.com', address: '12 Analytical Row', city: 'Springfield', postalCode: '62704', country: 'US' };
  const place = async () => (await app.request('POST', '/api/orders', { body: { customer, lines: [{ productId: 'p-104', quantity: 1 }] } })).body;
  const [shipped, waiting] = [await place(), await place()];
  await app.request('PATCH', `/api/orders/${shipped.id}`, { body: { status: 'shipped' } });
  const page = await app.open(t, '/admin/orders');
  await expect(page.getByRole('cell', { name: `#${waiting.number}`, exact: true })).toBeVisible();
  await expect(page).toHaveURL(`${app.url}/admin/orders`);

  await page.getByLabel('Status', { exact: true }).selectOption({ label: 'Shipped' });
  await expect(page.getByRole('cell', { name: `#${waiting.number}`, exact: true })).toBeHidden();
  const address = await narrowedAddress(page);

  for (const again of [page, await app.open(t, address)]) {
    await again.reload();
    await expect(again.getByRole('cell', { name: `#${shipped.number}`, exact: true })).toBeVisible();
    await expect(again.getByRole('cell', { name: `#${waiting.number}`, exact: true })).toBeHidden();
    await expect(chosen(again.getByLabel('Status', { exact: true }))).toHaveText('Shipped');
  }
});
