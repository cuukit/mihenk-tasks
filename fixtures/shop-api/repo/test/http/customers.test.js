import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createCustomer, startTestServer, STOREFRONT_KEY } from '../helpers/testServer.js';

let server;
before(async () => {
  server = await startTestServer();
});
after(() => server.close());

test('creates and reads a customer', async () => {
  const created = await createCustomer(server.request, { name: 'Ada', email: 'ada@example.com' });
  assert.match(created.id, /^cus_\d{6}$/);
  const res = await server.request('GET', `/customers/${created.id}`, { key: STOREFRONT_KEY });
  assert.equal(res.body.email, 'ada@example.com');
});

test('rejects an invalid email', async () => {
  const res = await server.request('POST', '/customers', { body: { name: 'X', email: 'not-an-email' } });
  assert.equal(res.status, 400);
  assert.equal(res.body.error.details[0].field, 'email');
});

test('rejects an email already in use', async () => {
  await createCustomer(server.request, { email: 'taken@example.com' });
  const res = await server.request('POST', '/customers', { body: { name: 'Y', email: 'taken@example.com' } });
  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, 'EMAIL_IN_USE');
});

test('finds customers by email', async () => {
  await createCustomer(server.request, { email: 'find.me@example.com' });
  const res = await server.request('GET', '/customers?email=find.me@example.com');
  assert.equal(res.body.total, 1);
  assert.equal(res.body.items[0].email, 'find.me@example.com');
});

test('updates a customer', async () => {
  const c = await createCustomer(server.request, { email: 'old@example.com' });
  const res = await server.request('PATCH', `/customers/${c.id}`, { body: { name: 'New Name' } });
  assert.equal(res.status, 200);
  assert.equal(res.body.name, 'New Name');
  const other = await createCustomer(server.request, { email: 'other@example.com' });
  const clash = await server.request('PATCH', `/customers/${other.id}`, { body: { email: 'old@example.com' } });
  assert.equal(clash.status, 409);
});

test('unknown customers are 404', async () => {
  const res = await server.request('GET', '/customers/cus_999999');
  assert.equal(res.status, 404);
});
