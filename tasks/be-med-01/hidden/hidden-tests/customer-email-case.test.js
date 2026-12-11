// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createApp } from '../src/app.js';

let app;
let base;

async function request(method, path, body) {
  const res = await fetch(base + path, {
    method,
    headers: { 'x-api-key': 'dev-storefront-key', ...(body ? { 'content-type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : undefined };
}

async function create(name, email) {
  const res = await request('POST', '/customers', { name, email });
  assert.equal(res.status, 201, JSON.stringify(res.body));
  return res.body;
}

const find = (email) => request('GET', `/customers?email=${encodeURIComponent(email)}`);

before(async () => {
  app = createApp({ seed: false, clock: { now: () => new Date('2026-05-01T12:00:00.000Z') } });
  await new Promise((resolve) => app.server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${app.server.address().port}`;
});

after(() => new Promise((resolve) => app.server.close(resolve)));

test('signing up again with different capitalization is refused', async () => {
  const dana = await create('Dana Smith', 'Dana.Smith@Example.com');
  assert.equal(dana.email, 'Dana.Smith@Example.com');
  for (const email of ['dana.smith@example.com', 'DANA.SMITH@EXAMPLE.COM', 'Dana.Smith@Example.com']) {
    const res = await request('POST', '/customers', { name: 'Dana again', email });
    assert.equal(res.status, 409, email);
    assert.equal(res.body.error.code, 'EMAIL_IN_USE', email);
  }
  const lower = await create('Lou', 'lou@example.com');
  const res = await request('POST', '/customers', { name: 'Lou again', email: 'Lou@Example.COM' });
  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, 'EMAIL_IN_USE');
  assert.equal(lower.email, 'lou@example.com');
});

test('different addresses are still accepted', async () => {
  await create('Ana', 'ana.b@example.com');
  await create('Anab', 'anab@example.com');
});

test('lookup by email ignores capitalization both ways and returns the address as typed', async () => {
  await create('Mixed Case', 'Mixed.Case@Example.org');
  for (const query of ['mixed.case@example.org', 'MIXED.CASE@EXAMPLE.ORG', 'Mixed.Case@Example.org']) {
    const res = await find(query);
    assert.equal(res.status, 200);
    assert.equal(res.body.total, 1, query);
    assert.equal(res.body.items[0].email, 'Mixed.Case@Example.org', query);
  }
  await create('Lower Case', 'lower.case@example.org');
  const res = await find('Lower.Case@EXAMPLE.org');
  assert.equal(res.body.total, 1);
  assert.equal(res.body.items[0].email, 'lower.case@example.org');
  assert.equal((await find('nobody@example.org')).body.total, 0);
});

test('changing the email to another customer\'s, in any capitalization, is refused', async () => {
  await create('Owner', 'Owner@Shop.example');
  const other = await create('Other', 'other@shop.example');
  const res = await request('PATCH', `/customers/${other.id}`, { email: 'owner@SHOP.example' });
  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, 'EMAIL_IN_USE');
  const unchanged = await request('GET', `/customers/${other.id}`);
  assert.equal(unchanged.body.email, 'other@shop.example');
});

test('a customer may change the capitalization of their own email', async () => {
  const me = await create('Me', 'me.myself@example.net');
  const res = await request('PATCH', `/customers/${me.id}`, { email: 'Me.Myself@Example.net' });
  assert.equal(res.status, 200, JSON.stringify(res.body));
  assert.equal(res.body.email, 'Me.Myself@Example.net');
  const found = await find('ME.MYSELF@EXAMPLE.NET');
  assert.equal(found.body.total, 1);
  assert.equal(found.body.items[0].id, me.id);
  assert.equal(found.body.items[0].email, 'Me.Myself@Example.net');
});

test('changing to a free address still works', async () => {
  const c = await create('Mover', 'mover@example.net');
  const res = await request('PATCH', `/customers/${c.id}`, { email: 'New.Mover@Example.net' });
  assert.equal(res.status, 200);
  assert.equal(res.body.email, 'New.Mover@Example.net');
  const clash = await request('POST', '/customers', { name: 'X', email: 'new.mover@example.net' });
  assert.equal(clash.status, 409);
  const freed = await request('POST', '/customers', { name: 'Y', email: 'MOVER@example.net' });
  assert.equal(freed.status, 201);
});
