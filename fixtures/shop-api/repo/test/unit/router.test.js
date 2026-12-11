import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MethodNotAllowedError, NotFoundError } from '../../src/http/errors.js';
import { Router } from '../../src/http/router.js';

test('matches literal and parameter segments', () => {
  const router = new Router();
  const handler = () => {};
  router.get('/orders/:id', handler);
  const { route, params } = router.match('GET', '/orders/ord_000001');
  assert.equal(route.handler, handler);
  assert.deepEqual(params, { id: 'ord_000001' });
});

test('accepts a trailing slash', () => {
  const router = new Router();
  router.get('/products', () => {});
  assert.ok(router.match('GET', '/products/'));
});

test('unknown paths are 404 and wrong methods 405', () => {
  const router = new Router();
  router.get('/products', () => {});
  assert.throws(() => router.match('GET', '/nope'), NotFoundError);
  assert.throws(() => router.match('DELETE', '/products'), MethodNotAllowedError);
});
