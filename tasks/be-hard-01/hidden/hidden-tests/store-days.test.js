// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from '../src/app.js';

// Starts the app with its own clock at `startIso`; `at(iso)` moves the clock.
async function start(startIso, config = {}) {
  let now = Date.parse(startIso);
  const app = createApp({ seed: false, clock: { now: () => new Date(now) }, config });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${app.server.address().port}`;

  async function request(method, path, body) {
    const res = await fetch(base + path, {
      method,
      headers: { 'x-api-key': 'dev-admin-key', ...(body ? { 'content-type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    const json = (res.headers.get('content-type') ?? '').includes('json');
    return { status: res.status, body: json && text ? JSON.parse(text) : undefined, text };
  }

  async function ok(method, path, body) {
    const res = await request(method, path, body);
    assert.ok(res.status < 300, `${method} ${path} -> ${res.status} ${res.text}`);
    return res.body ?? res.text;
  }

  const cat = await ok('POST', '/categories', { name: 'Coffee' });
  const product = await ok('POST', '/products', { sku: 'DAY-1', name: 'Beans', priceCents: 1000, categoryId: cat.id, initialStock: 1000 });
  const customer = await ok('POST', '/customers', { name: 'Night Owl', email: 'owl@example.com' });

  return {
    ok,
    at(iso) {
      now = Date.parse(iso);
    },
    async placeAt(iso) {
      now = Date.parse(iso);
      return ok('POST', '/orders', { customerId: customer.id, items: [{ productId: product.id, quantity: 1 }] });
    },
    async report(from, to = from) {
      return (await ok('GET', `/reports/daily-sales?from=${from}&to=${to}`)).days;
    },
    async exportedIds(from, to = from) {
      const csv = await ok('GET', `/exports/orders.csv?from=${from}&to=${to}`);
      const rows = csv.trim().split(/\r?\n/).slice(1).map((line) => line.split(','));
      return rows.map((r) => [r[0], r[2]]);
    },
    close: () => new Promise((resolve) => app.server.close(resolve)),
  };
}

const ordersOn = (days) => Object.fromEntries(days.map((d) => [d.day, d.orders]));

test('running since summer: a late-evening order in November stays on its New York day', async () => {
  const shop = await start('2026-07-15T12:00:00.000Z');
  try {
    const late = await shop.placeAt('2026-11-20T04:30:00.000Z'); // Nov 19, 23:30 EST
    const early = await shop.placeAt('2026-11-20T05:30:00.000Z'); // Nov 20, 00:30 EST
    assert.deepEqual(ordersOn(await shop.report('2026-11-19', '2026-11-20')), { '2026-11-19': 1, '2026-11-20': 1 });
    assert.deepEqual(await shop.exportedIds('2026-11-19'), [[late.id, '2026-11-19']]);
    assert.deepEqual(await shop.exportedIds('2026-11-20'), [[early.id, '2026-11-20']]);
  } finally {
    await shop.close();
  }
});

// The evening shift keeps the dashboard open; its "today" tile is polled.
test('a dashboard open since October shows all of Nov 19 until midnight', async () => {
  const shop = await start('2026-10-20T12:00:00.000Z');
  try {
    assert.equal((await shop.ok('GET', '/reports/today')).day, '2026-10-20');
    await shop.placeAt('2026-11-19T15:00:00.000Z'); // Nov 19, 10:00 EST
    assert.deepEqual(await shop.ok('GET', '/reports/today'), { day: '2026-11-19', orders: 1, totalCents: 1579 });
    await shop.placeAt('2026-11-20T04:10:00.000Z'); // Nov 19, 23:10 EST
    shop.at('2026-11-20T04:50:00.000Z'); // 23:50 EST
    assert.deepEqual(await shop.ok('GET', '/reports/today'), { day: '2026-11-19', orders: 2, totalCents: 3158 });
    shop.at('2026-11-20T05:10:00.000Z'); // Nov 20, 00:10 EST
    assert.deepEqual(await shop.ok('GET', '/reports/today'), { day: '2026-11-20', orders: 0, totalCents: 0 });
  } finally {
    await shop.close();
  }
});

test('a dashboard open since February counts the first hour after midnight in March', async () => {
  const shop = await start('2026-02-20T15:00:00.000Z');
  try {
    assert.equal((await shop.ok('GET', '/reports/today')).day, '2026-02-20');
    await shop.placeAt('2026-03-10T04:20:00.000Z'); // Mar 10, 00:20 EDT
    shop.at('2026-03-10T04:40:00.000Z');
    assert.deepEqual(await shop.ok('GET', '/reports/today'), { day: '2026-03-10', orders: 1, totalCents: 1579 });
  } finally {
    await shop.close();
  }
});

test('running since winter: a just-after-midnight order in June stays on its day', async () => {
  const shop = await start('2026-01-10T12:00:00.000Z');
  try {
    const order = await shop.placeAt('2026-06-10T04:30:00.000Z'); // Jun 10, 00:30 EDT
    assert.deepEqual(ordersOn(await shop.report('2026-06-09', '2026-06-10')), { '2026-06-09': 0, '2026-06-10': 1 });
    assert.deepEqual(await shop.exportedIds('2026-06-09'), []);
    assert.deepEqual(await shop.exportedIds('2026-06-10'), [[order.id, '2026-06-10']]);
    shop.at('2026-06-10T04:45:00.000Z');
    assert.equal((await shop.ok('GET', '/reports/today')).day, '2026-06-10');
  } finally {
    await shop.close();
  }
});

test('the day the clocks go back has 25 hours, and all of them count', async () => {
  const shop = await start('2026-09-01T12:00:00.000Z');
  try {
    const first = await shop.placeAt('2026-11-01T04:30:00.000Z'); // Nov 1, 00:30 EDT
    const last = await shop.placeAt('2026-11-02T04:30:00.000Z'); // Nov 1, 23:30 EST
    await shop.placeAt('2026-11-02T05:30:00.000Z'); // Nov 2, 00:30 EST
    await shop.placeAt('2026-11-01T03:30:00.000Z'); // Oct 31, 23:30 EDT
    assert.deepEqual(ordersOn(await shop.report('2026-10-31', '2026-11-02')), {
      '2026-10-31': 1,
      '2026-11-01': 2,
      '2026-11-02': 1,
    });
    assert.deepEqual(
      (await shop.exportedIds('2026-11-01')).map(([id]) => id).sort(),
      [first.id, last.id].sort(),
    );
  } finally {
    await shop.close();
  }
});

test('the store time zone is the configured one, not New York', async () => {
  const shop = await start('2026-01-10T12:00:00.000Z', { storeTimeZone: 'Europe/Berlin' });
  try {
    const order = await shop.placeAt('2026-07-01T22:30:00.000Z'); // Jul 2, 00:30 CEST
    assert.deepEqual(ordersOn(await shop.report('2026-07-01', '2026-07-02')), { '2026-07-01': 0, '2026-07-02': 1 });
    assert.deepEqual(await shop.exportedIds('2026-07-02'), [[order.id, '2026-07-02']]);
  } finally {
    await shop.close();
  }
});
