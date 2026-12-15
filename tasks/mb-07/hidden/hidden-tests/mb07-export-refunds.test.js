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
let refunded;
let untouched;
before(async () => {
  server = await start();
  const product = await server.request('POST', '/products', { sku: 'NET-1', name: 'Bowl', priceCents: 2000, initialStock: 100 });
  const placeAndPay = async (ref) => {
    const res = await server.request(
      'POST',
      '/orders',
      { customerEmail: 'net@example.com', items: [{ productId: product.body.id, quantity: 1 }] },
      STOREFRONT,
    );
    assert.equal(res.status, 201, JSON.stringify(res.body));
    await server.request('POST', `/orders/${res.body.id}/pay`, { paymentRef: ref }, STOREFRONT);
    return res.body;
  };
  // 20.00 + 4.99 shipping + 1.60 tax = 26.59
  refunded = await placeAndPay('ch_1');
  untouched = await placeAndPay('ch_2');
  for (const amountCents of [250, 100]) {
    const res = await server.request('POST', `/orders/${refunded.id}/refunds`, { amountCents, reason: 'chipped' });
    assert.equal(res.status, 201, JSON.stringify(res.body));
  }
});
after(() => server.close());

test('refunded and net columns', async () => {
  const res = await server.request('GET', '/exports/orders.csv');
  assert.equal(res.status, 200);
  const headers = headersOf(res.text);
  assert.ok(headers.includes('refunded'), headers.join(','));
  assert.ok(headers.includes('net'), headers.join(','));
  const row = rowsOf(res.text).find((r) => r.order_id === refunded.id);
  assert.equal(row.total, '26.59');
  assert.equal(row.refunded, '3.50');
  assert.equal(row.net, '23.09');
});

test('an order without refunds shows 0.00', async () => {
  const res = await server.request('GET', '/exports/orders.csv');
  const row = rowsOf(res.text).find((r) => r.order_id === untouched.id);
  assert.equal(row.refunded, '0.00');
  assert.equal(row.net, cents(untouched.totalCents));
});

test('a refund recorded later shows in the next export', async () => {
  await server.request('POST', `/orders/${untouched.id}/refunds`, { amountCents: 2659, reason: 'never arrived' });
  const res = await server.request('GET', '/exports/orders.csv');
  const row = rowsOf(res.text).find((r) => r.order_id === untouched.id);
  assert.equal(row.refunded, '26.59');
  assert.equal(row.net, '0.00');
  const other = rowsOf(res.text).find((r) => r.order_id === refunded.id);
  assert.equal(other.refunded, '3.50');
});
