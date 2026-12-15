// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createApp } from '../src/app.js';

const ADMIN = 'dev-admin-key';
const STOREFRONT = 'dev-storefront-key';

async function start(options = {}) {
  const app = createApp({ clock: { now: () => new Date('2026-03-02T10:00:00.000Z') }, ...options });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  async function request(method, path, body, key = ADMIN) {
    const res = await fetch(base + path, {
      method,
      headers: { 'x-api-key': key, ...(body !== undefined ? { 'content-type': 'application/json' } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    const json = (res.headers.get('content-type') ?? '').startsWith('application/json');
    return { status: res.status, body: text && json ? JSON.parse(text) : undefined, text };
  }
  return { request, close: () => new Promise((resolve) => app.server.close(resolve)) };
}


// The export as objects keyed by header (no field in these tests needs quoting).
function rowsOf(text) {
  const [header, ...rows] = text.replace(/\r\n$/, '').split('\r\n').map((line) => line.split(','));
  return rows.map((row) => Object.fromEntries(header.map((name, i) => [name, row[i]])));
}

function headersOf(text) {
  return text.split('\r\n')[0].split(',');
}

const cents = (n) => `${Math.floor(n / 100)}.${String(n % 100).padStart(2, '0')}`;

let server;
let pending;
let paid;
let bigPaid;
let cancelled;
before(async () => {
  server = await start();
  const product = await server.request('POST', '/products', { sku: 'FIN-1', name: 'Rug', priceCents: 1999, initialStock: 100 });
  const place = async (quantity) => {
    const res = await server.request(
      'POST',
      '/orders',
      { customerEmail: 'finance@example.com', items: [{ productId: product.body.id, quantity }] },
      STOREFRONT,
    );
    assert.equal(res.status, 201, JSON.stringify(res.body));
    return res.body;
  };
  pending = await place(1);
  paid = await place(2);
  await server.request('POST', `/orders/${paid.id}/pay`, { paymentRef: 'ch_1' }, STOREFRONT);
  bigPaid = await place(3);
  await server.request('POST', `/orders/${bigPaid.id}/pay`, { paymentRef: 'ch_2' }, STOREFRONT);
  cancelled = await place(1);
  assert.equal((await server.request('POST', `/orders/${cancelled.id}/cancel`, undefined, STOREFRONT)).status, 200);
});
after(() => server.close());

test('tax and shipping columns, as decimals', async () => {
  const res = await server.request('GET', '/exports/orders.csv');
  assert.equal(res.status, 200);
  const headers = headersOf(res.text);
  assert.ok(headers.includes('tax'), headers.join(','));
  assert.ok(headers.includes('shipping'), headers.join(','));
  const rows = rowsOf(res.text);
  for (const order of [pending, paid, bigPaid]) {
    const row = rows.find((r) => r.order_id === order.id);
    assert.ok(row, `row for ${order.id}`);
    assert.equal(row.tax, cents(order.taxCents));
    assert.equal(row.shipping, cents(order.shippingCents));
  }
  const small = rows.find((r) => r.order_id === paid.id);
  assert.equal(small.tax, '3.20');
  assert.equal(small.shipping, '4.99');
  const big = rows.find((r) => r.order_id === bigPaid.id);
  assert.equal(big.tax, '4.80');
  assert.equal(big.shipping, '0.00');
});

test('the existing columns are still there', async () => {
  const res = await server.request('GET', '/exports/orders.csv');
  const headers = headersOf(res.text);
  for (const name of ['order_id', 'created_at', 'status', 'customer_email', 'items', 'subtotal', 'total']) {
    assert.ok(headers.includes(name), `missing ${name}`);
  }
  const row = rowsOf(res.text).find((r) => r.order_id === paid.id);
  assert.equal(row.total, cents(paid.totalCents));
  assert.equal(row.subtotal, '39.98');
});

test('cancelled orders are left out', async () => {
  const res = await server.request('GET', '/exports/orders.csv');
  const ids = rowsOf(res.text).map((r) => r.order_id);
  assert.deepEqual(ids, [pending.id, paid.id, bigPaid.id]);
});

test('includeCancelled=true puts them back', async () => {
  const res = await server.request('GET', '/exports/orders.csv?includeCancelled=true');
  assert.equal(res.status, 200);
  const rows = rowsOf(res.text);
  assert.deepEqual(rows.map((r) => r.order_id), [pending.id, paid.id, bigPaid.id, cancelled.id]);
  const row = rows.find((r) => r.order_id === cancelled.id);
  assert.equal(row.status, 'cancelled');
  assert.equal(row.tax, cents(cancelled.taxCents));
});
