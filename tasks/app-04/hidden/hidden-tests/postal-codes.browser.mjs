// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { expect, useApp } from './app.mjs';

const app = useApp();

const placeOrder = (page) => page.getByRole('button', { name: 'Place order' });

async function openCheckout(t) {
  const page = await app.open(t, '/products');
  await page.getByRole('button', { name: 'Add Dot Grid Notebook to cart' }).click();
  await page.getByRole('link', { name: 'Cart, 1 item' }).click();
  await page.getByRole('link', { name: 'Go to checkout' }).click();
  await page.getByLabel('Full name').fill('Ada Lovelace');
  await page.getByLabel('Email').fill('ada@example.com');
  await page.getByLabel('Address', { exact: true }).fill('12 Analytical Row');
  await page.getByLabel('City').fill('Springfield');
  return page;
}

const byButton = (page) => placeOrder(page).click();
const byEnter = (page) => page.getByLabel('Postal code').press('Enter');

/** The customer the order is placed for; `submit` is how the form is sent. */
async function orderedWith(page, country, typed, submit = byButton) {
  await page.getByLabel('Country').selectOption({ label: country });
  await page.getByLabel('Postal code').fill(typed);
  await submit(page);
  await expect(page).toHaveURL(/\/orders\/[^/]+$/);
  const order = await app.request('GET', `/api/orders/${page.url().split('/').at(-1)}`);
  return order.body.customer;
}

for (const [country, code, cases] of [
  ['United Kingdom', 'GB', [['sw1a1aa', 'SW1A 1AA'], ['m11ae', 'M1 1AE'], ['  M60  1NW ', 'M60 1NW'], ['cr 26 xh', 'CR2 6XH'], ['EC1A 1BB', 'EC1A 1BB']]],
  ['Netherlands', 'NL', [['1012ab', '1012 AB'], ['1012  Ab', '1012 AB']]],
  ['United States', 'US', [['62704', '62704'], ['627041234', '62704-1234'], ['62704 1234', '62704-1234'], ['62704-1234', '62704-1234']]],
  ['Germany', 'DE', [['01067', '01067'], [' 010 67', '01067']]],
  ['Canada', 'CA', [['k1a0b1', 'K1A 0B1'], ['V6B 4y8', 'V6B 4Y8'], ['h2 x1y4', 'H2X 1Y4']]],
]) {
  test(`the order gets the official form: ${country}`, async (t) => {
    for (const [typed, official] of cases) {
      const page = await openCheckout(t);
      const customer = await orderedWith(page, country, typed);
      assert.equal(customer.postalCode, official, `"${typed}"`);
      assert.equal(customer.country, code);
      assert.equal(customer.city, 'Springfield');
    }
  });
}

test('the order gets the official form when Enter in the field sends it', async (t) => {
  for (const [country, typed, official] of [
    ['United Kingdom', 'm11ae', 'M1 1AE'],
    ['Canada', 'k1a0b1', 'K1A 0B1'],
  ]) {
    const page = await openCheckout(t);
    const customer = await orderedWith(page, country, typed, byEnter);
    assert.equal(customer.postalCode, official, `"${typed}"`);
  }
});

test('what is no postal code of that country is refused', async (t) => {
  const page = await openCheckout(t);
  for (const [country, typed] of [
    ['Canada', 'K1A 0B'],
    ['Canada', '62704'],
    ['Canada', 'D1A 0B1'],
    ['Canada', 'K1O 0B1'],
    ['Canada', 'K1A 0U1'],
    ['Canada', 'W1A 0B1'],
    ['Canada', 'Z1A 0B1'],
    ['United States', 'K1A 0B1'],
    ['United States', '6270'],
    ['United States', '62704-12'],
    ['Germany', '0106'],
    ['Netherlands', '1012 A'],
    ['United Kingdom', '62704'],
    ['United Kingdom', '   '],
  ]) {
    await page.getByLabel('Country').selectOption({ label: country });
    await page.getByLabel('Postal code').fill(typed);
    // The mistake goes away as soon as it is being corrected, so what is seen below is about this one.
    await expect(page.getByText('Enter a valid postal code')).toHaveCount(0);
    await placeOrder(page).click();
    await expect(page.getByText('Enter a valid postal code'), `${country}: "${typed}"`).toBeVisible();
    await expect(page).toHaveURL(`${app.url}/checkout`);
  }
  const customer = await orderedWith(page, 'Canada', 'k1a 0b1');
  assert.equal(customer.postalCode, 'K1A 0B1');
});
