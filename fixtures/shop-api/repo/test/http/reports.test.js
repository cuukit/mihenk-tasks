import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createCategory, createCustomer, createProduct, startTestServer, STOREFRONT_KEY } from '../helpers/testServer.js';

let server;
let customer;
let beans;

before(async () => {
  server = await startTestServer();
  const cat = await createCategory(server.request);
  customer = await createCustomer(server.request);
  beans = await createProduct(server.request, { sku: 'B-1', name: 'Beans', priceCents: 1000, initialStock: 100, categoryId: cat.id });
});
after(() => server.close());

async function placeAt(iso, quantity = 1) {
  server.clock.set(iso);
  const res = await server.request('POST', '/orders', {
    key: STOREFRONT_KEY,
    body: { customerId: customer.id, items: [{ productId: beans.id, quantity }] },
  });
  assert.equal(res.status, 201);
  return res.body;
}

async function exportCsv(query) {
  const res = await server.request('GET', `/exports/orders.csv${query}`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /^text\/csv/);
  return res.text.trimEnd().split('\r\n');
}

// The shop is in New York: UTC-5 in winter.
test('counts orders on the store day they were placed', async () => {
  const morning = await placeAt('2026-02-10T15:00:00.000Z'); // 10:00
  const evening = await placeAt('2026-02-11T04:30:00.000Z', 2); // 23:30 on the 10th
  await placeAt('2026-02-11T05:30:00.000Z'); // 00:30 on the 11th
  const cancelled = await placeAt('2026-02-10T16:00:00.000Z');
  await server.request('POST', `/orders/${cancelled.id}/cancel`);

  const res = await server.request('GET', '/reports/daily-sales?from=2026-02-09&to=2026-02-11');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, {
    from: '2026-02-09',
    to: '2026-02-11',
    days: [
      { day: '2026-02-09', orders: 0, totalCents: 0, refundedCents: 0 },
      { day: '2026-02-10', orders: 2, totalCents: morning.totalCents + evening.totalCents, refundedCents: 0 },
      { day: '2026-02-11', orders: 1, totalCents: 1579, refundedCents: 0 },
    ],
  });
});

test('the dashboard shows today so far, in store time', async () => {
  await placeAt('2026-02-20T04:00:00.000Z'); // 23:00 on the 19th
  server.clock.set('2026-02-20T04:59:00.000Z');
  const late = await server.request('GET', '/reports/today');
  assert.deepEqual(late.body, { day: '2026-02-19', orders: 1, totalCents: 1579 });
  server.clock.set('2026-02-20T05:01:00.000Z');
  assert.deepEqual((await server.request('GET', '/reports/today')).body, { day: '2026-02-20', orders: 0, totalCents: 0 });
});

test('daily sales count refunds on the day they were made', async () => {
  const order = await placeAt('2026-02-24T15:00:00.000Z');
  await server.request('POST', `/orders/${order.id}/pay`);
  server.clock.set('2026-02-26T15:00:00.000Z');
  await server.request('POST', `/orders/${order.id}/refund`, { body: { reason: 'damaged' } });
  const res = await server.request('GET', '/reports/daily-sales?from=2026-02-24&to=2026-02-26');
  assert.deepEqual(
    res.body.days.map((d) => [d.day, d.orders, d.refundedCents]),
    [
      ['2026-02-24', 1, 0],
      ['2026-02-25', 0, 0],
      ['2026-02-26', 0, order.totalCents],
    ],
  );
});

test('the order export lists the orders placed within the store days', async () => {
  const lines = await exportCsv('?from=2026-02-10&to=2026-02-10');
  assert.equal(lines[0], 'order_id,placed_at,store_day,customer_id,status,items,subtotal,discount,shipping,tax,total,refunded');
  const rows = lines.slice(1).map((line) => line.split(','));
  assert.deepEqual(
    rows.map((r) => [r[1], r[2], r[4], r[5]]),
    [
      ['2026-02-10T15:00:00.000Z', '2026-02-10', 'pending', '1'],
      ['2026-02-10T16:00:00.000Z', '2026-02-10', 'cancelled', '1'],
      ['2026-02-11T04:30:00.000Z', '2026-02-10', 'pending', '2'],
    ],
  );
  assert.deepEqual(rows[2].slice(6), ['20.00', '0.00', '4.99', '1.60', '26.59', '']);
});

test('the export defaults to today and validates its range', async () => {
  server.clock.set('2026-02-20T04:30:00.000Z');
  const today = await exportCsv('');
  assert.equal(today.length, 2);
  assert.equal(today[1].split(',')[2], '2026-02-19');

  const bad = await server.request('GET', '/exports/orders.csv?from=2026-02-11&to=2026-02-10');
  assert.equal(bad.status, 400);
  assert.equal(bad.body.error.details[0].field, 'from');
  const notADay = await server.request('GET', '/reports/daily-sales?from=yesterday');
  assert.equal(notADay.status, 400);
  assert.equal(notADay.body.error.details[0].field, 'from');
  const tooLong = await server.request('GET', '/reports/daily-sales?from=2026-01-01&to=2026-06-30');
  assert.equal(tooLong.body.error.details[0].field, 'to');
});

test('reports are for the back office only', async () => {
  for (const path of ['/reports/today', '/reports/daily-sales', '/exports/orders.csv']) {
    assert.equal((await server.request('GET', path, { key: STOREFRONT_KEY })).status, 403, path);
  }
});

test('lists products running low, fewest available first', async () => {
  const cat = await createCategory(server.request, 'Gear');
  await createProduct(server.request, { sku: 'L-1', name: 'Kettle', initialStock: 2, categoryId: cat.id });
  await createProduct(server.request, { sku: 'L-2', name: 'Grinder', initialStock: 2, categoryId: cat.id });
  await createProduct(server.request, { sku: 'L-3', name: 'Scale', initialStock: 0, categoryId: cat.id });
  const res = await server.request('GET', '/reports/low-stock?threshold=2');
  assert.deepEqual(
    res.body.items.map((i) => [i.sku, i.available]),
    [
      ['L-3', 0],
      ['L-2', 2],
      ['L-1', 2],
    ],
  );
  assert.equal(res.body.threshold, 2);
  assert.equal((await server.request('GET', '/reports/low-stock?threshold=-1')).status, 400);
});
