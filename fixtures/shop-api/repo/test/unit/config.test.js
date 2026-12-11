import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadConfig, mergeConfig, parseApiKeys } from '../../src/config.js';

test('loadConfig has defaults', () => {
  const config = loadConfig({});
  assert.equal(config.port, 4310);
  assert.equal(config.apiKeys['dev-admin-key'].role, 'admin');
});

test('loadConfig reads the environment', () => {
  const config = loadConfig({ PORT: '9000', SHOP_API_KEYS: 'k1:shop:storefront', SHOP_TAX_RATE_BPS: '0' });
  assert.equal(config.port, 9000);
  assert.deepEqual(config.apiKeys, { k1: { clientId: 'shop', role: 'storefront' } });
  assert.equal(config.pricing.taxRateBps, 0);
});

test('parseApiKeys rejects malformed entries', () => {
  assert.throws(() => parseApiKeys('justakey'), /Invalid SHOP_API_KEYS/);
});

test('mergeConfig merges nested objects one level deep', () => {
  const merged = mergeConfig(loadConfig({}), { pricing: { taxRateBps: 0 } });
  assert.equal(merged.pricing.taxRateBps, 0);
  assert.equal(merged.pricing.shippingFlatCents, 499);
});

test('loadConfig reads the store time zone and the cache switch', () => {
  const defaults = loadConfig({});
  assert.equal(defaults.storeTimeZone, 'America/New_York');
  assert.equal(defaults.catalog.cacheListings, true);
  const config = loadConfig({ SHOP_TIME_ZONE: 'Europe/Istanbul', SHOP_CATALOG_CACHE: '0' });
  assert.equal(config.storeTimeZone, 'Europe/Istanbul');
  assert.equal(config.catalog.cacheListings, false);
});
