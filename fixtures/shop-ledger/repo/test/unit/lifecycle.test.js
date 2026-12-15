import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assertTransition, canTransition, ORDER_STATUSES } from '../../src/orders/lifecycle.js';

test('the main path is allowed', () => {
  assert.ok(canTransition('pending', 'paid'));
  assert.ok(canTransition('paid', 'shipped'));
  assert.ok(canTransition('shipped', 'delivered'));
});

test('nothing follows a delivered or cancelled order', () => {
  for (const to of ORDER_STATUSES) {
    assert.equal(canTransition('delivered', to), false);
    assert.equal(canTransition('cancelled', to), false);
  }
});

test('going back is not allowed', () => {
  assert.equal(canTransition('shipped', 'paid'), false);
  assert.equal(canTransition('paid', 'pending'), false);
});

test('assertTransition throws a 409 INVALID_TRANSITION', () => {
  assert.throws(() => assertTransition({ id: 'ord_1', status: 'delivered' }, 'paid'), {
    status: 409,
    code: 'INVALID_TRANSITION',
  });
});
