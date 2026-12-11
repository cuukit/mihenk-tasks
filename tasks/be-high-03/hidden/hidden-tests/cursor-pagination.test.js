// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from '../src/app.js';

async function start() {
  let now = Date.parse('2026-05-01T12:00:00.000Z');
  const app = createApp({ seed: false, clock: { now: () => new Date(now) } });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${app.server.address().port}`;

  async function request(method, path, body) {
    const res = await fetch(base + path, {
      method,
      headers: { 'x-api-key': 'dev-admin-key', ...(body ? { 'content-type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : undefined };
  }

  async function ok(method, path, body) {
    const res = await request(method, path, body);
    assert.ok(res.status < 300, `${method} ${path} -> ${res.status} ${JSON.stringify(res.body)}`);
    return res.body;
  }

  async function get(path) {
    return ok('GET', path);
  }

  // Follows nextCursor from the first page to the end.
  async function walk(path, limit, onPage = async () => {}) {
    const sep = path.includes('?') ? '&' : '?';
    const pages = [];
    let body = await get(`${path}${sep}limit=${limit}`);
    pages.push(body);
    await onPage(pages.length, body);
    while (body.nextCursor !== null) {
      assert.equal(typeof body.nextCursor, 'string', `nextCursor missing on ${path}: ${JSON.stringify(body)}`);
      assert.ok(pages.length < 50, 'too many pages');
      body = await get(`${path}${sep}limit=${limit}&cursor=${encodeURIComponent(body.nextCursor)}`);
      pages.push(body);
      await onPage(pages.length, body);
    }
    return { pages, items: pages.flatMap((p) => p.items) };
  }

  return {
    request,
    ok,
    get,
    walk,
    tick: (ms = 1000) => {
      now += ms;
    },
    close: () => new Promise((resolve) => app.server.close(resolve)),
  };
}

const names = (items) => items.map((i) => i.name);

async function catalog(api, category, productNames) {
  const cat = await api.ok('POST', '/categories', { name: category });
  const products = {};
  for (const [i, name] of productNames.entries()) {
    products[name] = await api.ok('POST', '/products', { sku: `${category.slice(0, 3).toUpperCase()}-${i}`, name, priceCents: 1000, categoryId: cat.id, initialStock: 100 });
  }
  return { cat, products };
}

test('products: following cursors visits every product once, by name, within filters', async () => {
  const api = await start();
  try {
    await catalog(api, 'Coffee', ['Kenya', 'Brazil', 'Ethiopia', 'Colombia', 'Peru']);
    await catalog(api, 'Gear', ['Kettle', 'Aeropress']);
    const all = await api.walk('/products', 3);
    assert.deepEqual(names(all.items), ['Aeropress', 'Brazil', 'Colombia', 'Ethiopia', 'Kenya', 'Kettle', 'Peru']);
    assert.equal(all.pages.length, 3);
    assert.equal(all.pages.at(-1).nextCursor, null);

    const coffee = await api.walk('/products?category=coffee', 2);
    assert.deepEqual(names(coffee.items), ['Brazil', 'Colombia', 'Ethiopia', 'Kenya', 'Peru']);
    for (const page of coffee.pages.slice(1)) assert.equal(page.total, 5);

    const gear = await api.walk('/products?category=gear', 2);
    assert.equal(gear.pages.length, 1);
    assert.equal(gear.pages[0].nextCursor, null);

    const byName = await api.walk('/products?q=e', 1);
    assert.deepEqual(names(byName.items), ['Aeropress', 'Ethiopia', 'Kenya', 'Kettle', 'Peru']);
  } finally {
    await api.close();
  }
});

test('products: a product created before the cursor is neither repeated nor shifts the rest', async () => {
  const api = await start();
  try {
    const { cat } = await catalog(api, 'Stable', ['S1', 'S2', 'S3', 'S4', 'S5', 'S6']);
    const seen = await api.walk('/products?category=stable', 2, async (n) => {
      if (n === 1) await api.ok('POST', '/products', { sku: 'STA-NEW', name: 'S1b', priceCents: 1, categoryId: cat.id });
    });
    assert.deepEqual(names(seen.items), ['S1', 'S2', 'S3', 'S4', 'S5', 'S6']);
    assert.equal(seen.pages[1].total, 7);
  } finally {
    await api.close();
  }
});

test('products: archiving a product already returned does not skip the next one', async () => {
  const api = await start();
  try {
    const { products } = await catalog(api, 'Shrink', ['R1', 'R2', 'R3', 'R4', 'R5', 'R6']);
    const seen = await api.walk('/products?category=shrink', 2, async (n) => {
      if (n === 1) await api.ok('DELETE', `/products/${products.R1.id}`);
      if (n === 2) await api.ok('DELETE', `/products/${products.R2.id}`);
    });
    assert.deepEqual(names(seen.items), ['R1', 'R2', 'R3', 'R4', 'R5', 'R6']);
  } finally {
    await api.close();
  }
});

test('products: archiving the last product of the page just returned does not break the walk', async () => {
  const api = await start();
  try {
    const { products } = await catalog(api, 'Edge', ['E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7']);
    const seen = await api.walk('/products?category=edge', 2, async (n, page) => {
      if (n === 1) await api.ok('DELETE', `/products/${products[page.items.at(-1).name].id}`);
      if (n === 2) await api.ok('DELETE', `/products/${products[page.items.at(-1).name].id}`);
    });
    assert.deepEqual(names(seen.items), ['E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7']);
  } finally {
    await api.close();
  }
});

test('orders: cancelling the last order of a filtered page does not break the walk', async () => {
  const api = await start();
  try {
    const { products } = await catalog(api, 'Coffee', ['Beans']);
    const customer = await api.ok('POST', '/customers', { name: 'Edge', email: 'edge@example.com' });
    const placed = [];
    for (let i = 0; i < 5; i += 1) {
      api.tick();
      placed.push(await api.ok('POST', '/orders', { customerId: customer.id, items: [{ productId: products.Beans.id, quantity: 1 }] }));
    }
    const seen = await api.walk('/orders?status=pending', 2, async (n, page) => {
      if (n === 1) await api.ok('POST', `/orders/${page.items.at(-1).id}/cancel`);
    });
    assert.deepEqual(
      seen.items.map((o) => o.id),
      placed.map((o) => o.id).reverse(),
    );
  } finally {
    await api.close();
  }
});

test('orders: newest first, stable while new orders arrive, filters kept', async () => {
  const api = await start();
  try {
    const { products } = await catalog(api, 'Coffee', ['Beans']);
    const customer = await api.ok('POST', '/customers', { name: 'Ord', email: 'ord@example.com' });
    const place = async () => {
      api.tick();
      return api.ok('POST', '/orders', { customerId: customer.id, items: [{ productId: products.Beans.id, quantity: 1 }] });
    };
    const placed = [];
    for (let i = 0; i < 5; i += 1) placed.push(await place());
    const expected = placed.map((o) => o.id).reverse();

    let late;
    const seen = await api.walk('/orders', 2, async (n) => {
      if (n === 1) late = await place();
    });
    assert.deepEqual(
      seen.items.map((o) => o.id),
      expected,
    );

    await api.ok('POST', `/orders/${placed[1].id}/cancel`);
    await api.ok('POST', `/orders/${placed[3].id}/cancel`);
    const pending = await api.walk(`/orders?status=pending&customerId=${customer.id}`, 2);
    assert.deepEqual(
      pending.items.map((o) => o.id),
      [late.id, placed[4].id, placed[2].id, placed[0].id],
    );
    assert.equal(pending.pages.at(-1).nextCursor, null);
    assert.equal(pending.pages.length, 2);
  } finally {
    await api.close();
  }
});

test('customers: oldest first, ends exactly on the last one', async () => {
  const api = await start();
  try {
    const created = [];
    for (let i = 1; i <= 4; i += 1) {
      api.tick();
      created.push(await api.ok('POST', '/customers', { name: `C${i}`, email: `c${i}@example.com` }));
    }
    const seen = await api.walk('/customers', 2);
    assert.deepEqual(
      seen.items.map((c) => c.id),
      created.map((c) => c.id),
    );
    assert.equal(seen.pages.length, 2);
    assert.equal(seen.pages[1].items.length, 2);
    assert.equal(seen.pages[1].nextCursor, null);
  } finally {
    await api.close();
  }
});

test('coupons and categories: ordered walks with exact multiples', async () => {
  const api = await start();
  try {
    for (const code of ['DELTA', 'ALPHA', 'CHARLIE', 'BRAVO']) {
      await api.ok('POST', '/coupons', { code, type: 'fixed', value: 100 });
    }
    const coupons = await api.walk('/coupons', 2);
    assert.deepEqual(
      coupons.items.map((c) => c.code),
      ['ALPHA', 'BRAVO', 'CHARLIE', 'DELTA'],
    );
    assert.equal(coupons.pages.length, 2);
    assert.equal(coupons.pages[0].nextCursor === null, false);
    assert.equal(coupons.pages[1].nextCursor, null);

    for (const name of ['Tea', 'Books', 'Mugs']) await api.ok('POST', '/categories', { name });
    const categories = await api.walk('/categories', 1);
    assert.deepEqual(names(categories.items), ['Books', 'Mugs', 'Tea']);
    const single = await api.get('/categories?limit=3');
    assert.equal(single.nextCursor, null);
  } finally {
    await api.close();
  }
});

test('response shapes with and without a cursor, and a changing limit', async () => {
  const api = await start();
  try {
    await catalog(api, 'Coffee', ['A', 'B', 'C', 'D', 'E', 'F', 'G']);
    const first = await api.get('/products?limit=2');
    assert.deepEqual(names(first.items), ['A', 'B']);
    assert.equal(first.page, 1);
    assert.equal(first.limit, 2);
    assert.equal(first.total, 7);
    assert.equal(first.hasMore, true);
    assert.equal(typeof first.nextCursor, 'string');

    const next = await api.get(`/products?limit=3&cursor=${encodeURIComponent(first.nextCursor)}`);
    assert.deepEqual(names(next.items), ['C', 'D', 'E']);
    assert.equal(next.limit, 3);
    assert.equal(next.total, 7);
    assert.equal(typeof next.nextCursor, 'string');

    const second = await api.get('/products?limit=2&page=2');
    assert.deepEqual(names(second.items), ['C', 'D']);
    const afterSecond = await api.get(`/products?limit=2&cursor=${encodeURIComponent(second.nextCursor)}`);
    assert.deepEqual(names(afterSecond.items), ['E', 'F']);

    const last = await api.get(`/products?limit=10&cursor=${encodeURIComponent(afterSecond.nextCursor)}`);
    assert.deepEqual(names(last.items), ['G']);
    assert.equal(last.nextCursor, null);

    const lastPage = await api.get('/products?limit=2&page=4');
    assert.deepEqual(names(lastPage.items), ['G']);
    assert.equal(lastPage.nextCursor, null);
  } finally {
    await api.close();
  }
});

test('cursor with page is refused, and malformed cursors are refused', async () => {
  const api = await start();
  try {
    await catalog(api, 'Coffee', ['A', 'B', 'C']);
    const first = await api.get('/products?limit=1');
    const both = await api.request('GET', `/products?page=2&cursor=${encodeURIComponent(first.nextCursor)}`);
    assert.equal(both.status, 400);
    assert.equal(both.body.error.code, 'VALIDATION_ERROR');
    assert.ok(both.body.error.details.some((d) => d.field === 'cursor'));

    const garbage = [
      'not-a-cursor',
      '%%%',
      Buffer.from('{"broken":').toString('base64url'),
      first.nextCursor.slice(0, Math.max(1, Math.floor(first.nextCursor.length / 2))) + '!',
    ];
    for (const path of ['/products', '/orders', '/customers', '/coupons', '/categories']) {
      for (const cursor of garbage) {
        const res = await api.request('GET', `${path}?cursor=${encodeURIComponent(cursor)}`);
        assert.equal(res.status, 400, `${path} ${cursor}`);
        assert.equal(res.body.error.code, 'INVALID_CURSOR', `${path} ${cursor}: ${JSON.stringify(res.body)}`);
      }
    }
  } finally {
    await api.close();
  }
});
