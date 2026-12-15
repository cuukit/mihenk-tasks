import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadConfig, mergeConfig, parseApiKeys } from '../../src/config.js';

test('defaults', () => {
  const config = loadConfig({});
  assert.equal(config.port, 4340);
  assert.equal(config.pricing.taxRateBps, 800);
  assert.equal(config.logRequests, false);
});

test('reads the environment', () => {
  const config = loadConfig({ PORT: '9000', SHOP_TAX_RATE_BPS: '1000', SHOP_LOG_REQUESTS: '1' });
  assert.equal(config.port, 9000);
  assert.equal(config.pricing.taxRateBps, 1000);
  assert.equal(config.logRequests, true);
});

test('merges overrides one level deep', () => {
  const merged = mergeConfig(loadConfig({}), { pricing: { taxRateBps: 0 } });
  assert.equal(merged.pricing.taxRateBps, 0);
  assert.equal(merged.pricing.shippingFlatCents, 499);
});

test('parses API keys', () => {
  assert.deepEqual(parseApiKeys('k1:app:admin'), { k1: { clientId: 'app', role: 'admin' } });
  assert.throws(() => parseApiKeys('broken'));
});
