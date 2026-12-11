import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEventBus } from '../../src/events/bus.js';

test('delivers to every subscriber of a type, in order, before publish returns', () => {
  const bus = createEventBus();
  const seen = [];
  bus.subscribe('a', (p) => seen.push(['first', p.n]));
  bus.subscribe('a', (p) => seen.push(['second', p.n]));
  bus.subscribe('b', () => seen.push(['other']));
  bus.publish('a', { n: 1 });
  assert.deepEqual(seen, [
    ['first', 1],
    ['second', 1],
  ]);
});

test('unsubscribing stops delivery; publishing without subscribers is fine', () => {
  const bus = createEventBus();
  let calls = 0;
  const off = bus.subscribe('a', () => {
    calls += 1;
  });
  bus.publish('a', {});
  off();
  bus.publish('a', {});
  bus.publish('nobody', {});
  assert.equal(calls, 1);
  assert.equal(bus.subscriberCount('a'), 0);
});
