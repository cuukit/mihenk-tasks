// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from '../src/app.js';

// One shop, one large order with a coupon, paid and then refunded.
async function shopWithRefundedOrder(options = {}) {
  const app = createApp({ seed: false, clock: { now: () => new Date('2026-05-04T16:20:00.000Z') }, ...options });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  async function req(method, path, body) {
    const res = await fetch(base + path, {
      method,
      headers: { 'x-api-key': 'dev-admin-key', ...(body ? { 'content-type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    assert.ok(res.status < 300, `${method} ${path} -> ${res.status} ${text}`);
    return (res.headers.get('content-type') ?? '').includes('json') ? JSON.parse(text) : text;
  }
  const cat = await req('POST', '/categories', { name: 'Machines' });
  const machine = await req('POST', '/products', { sku: 'ESP-1', name: 'Espresso Machine', priceCents: 64950, categoryId: cat.id, initialStock: 10 });
  const mug = await req('POST', '/products', { sku: 'MUG-1', name: 'Mug', priceCents: 1800, categoryId: cat.id, initialStock: 10 });
  await req('POST', '/coupons', { code: 'TENOFF', type: 'percent', value: 10 });
  const customer = await req('POST', '/customers', { name: 'Ada Byron', email: 'ada@example.com' });
  const order = await req('POST', '/orders', {
    customerId: customer.id,
    items: [
      { productId: machine.id, quantity: 2 },
      { productId: mug.id, quantity: 1 },
    ],
    couponCode: 'TENOFF',
  });
  await req('POST', `/orders/${order.id}/pay`);
  const receipt = await req('GET', `/orders/${order.id}/receipt`);
  await req('POST', `/orders/${order.id}/refund`, { reason: 'changed mind' });
  const summary = await req('GET', `/v1/orders/${order.id}/summary`);
  const csv = await req('GET', '/exports/orders.csv?from=2026-05-04&to=2026-05-04');
  await new Promise((resolve) => app.server.close(resolve));
  return { order, receipt, summary, csv };
}

const summaryIn = (code) => ({
  status: 'refunded',
  lines: [`2 x Espresso Machine @ ${code} 649.50 = ${code} 1,299.00`, `1 x Mug @ ${code} 18.00 = ${code} 18.00`],
  subtotal: `${code} 1,317.00`,
  discount: `${code} -131.70`,
  shipping: `${code} 0.00`,
  tax: `${code} 94.82`,
  total: `${code} 1,280.12`,
  refunded: `${code} -1,280.12`,
});

const pick = (summary) => Object.fromEntries(Object.keys(summaryIn('X')).map((k) => [k, summary[k]]));

const receiptIn = (code) =>
  [
    '2 x Espresso Machine             X 1299.00',
    '1 x Mug                            X 18.00',
    '',
    'Subtotal                         X 1317.00',
    'Discount (TENOFF)                 X 131.70',
    'Shipping                                free',
    'Tax                                X 94.82',
    'Total                            X 1280.12',
  ].map((line) => line.replace('X ', `${code} `));

const receiptBody = (receipt) => receipt.trimEnd().split('\n').slice(3);

const CSV_ROW_AMOUNTS = ['1317.00', '131.70', '0.00', '94.82', '1280.12', '-1280.12'];
const csvAmounts = (csv) => csv.trim().split(/\r?\n/)[1].split(',').slice(6);

test('in dollars, the back-office summary keeps its format: signs and thousands separators', async () => {
  const { summary } = await shopWithRefundedOrder();
  assert.deepEqual(pick(summary), summaryIn('USD'));
});

test('in dollars, the receipt and the export keep their format', async () => {
  const { receipt, csv } = await shopWithRefundedOrder();
  assert.deepEqual(receiptBody(receipt), receiptIn('USD'));
  assert.deepEqual(csvAmounts(csv), CSV_ROW_AMOUNTS);
});

test('with the currency set to CAD, the summary shows CAD in the same format', async () => {
  const { summary } = await shopWithRefundedOrder({ config: { currency: 'CAD' } });
  assert.deepEqual(pick(summary), summaryIn('CAD'));
});

test('with the currency set to CAD, the receipt shows CAD and the export stays plain numbers', async () => {
  const { receipt, csv } = await shopWithRefundedOrder({ config: { currency: 'CAD' } });
  assert.deepEqual(receiptBody(receipt), receiptIn('CAD'));
  assert.deepEqual(csvAmounts(csv), CSV_ROW_AMOUNTS);
  assert.doesNotMatch(receipt, /USD/);
});

test('the currency can come from SHOP_CURRENCY', async () => {
  const { receipt, summary } = await shopWithRefundedOrder({ env: { SHOP_CURRENCY: 'EUR' } });
  assert.deepEqual(receiptBody(receipt), receiptIn('EUR'));
  assert.equal(summary.refunded, 'EUR -1,280.12');
});
