// Configuration is read once at startup. Everything that differs between
// environments lives here; services receive the parts they need.

const DEFAULT_API_KEYS = {
  'dev-admin-key': { clientId: 'backoffice', role: 'admin' },
  'dev-storefront-key': { clientId: 'storefront', role: 'storefront' },
};

const DEFAULTS = {
  port: 4310,
  apiKeys: DEFAULT_API_KEYS,
  pagination: { defaultLimit: 20, maxLimit: 100 },
  pricing: {
    // Basis points: 800 = 8%.
    taxRateBps: 800,
    shippingFlatCents: 499,
    freeShippingOverCents: 5000,
  },
  // Reports and exports count days in the shop's own time zone.
  storeTimeZone: 'America/New_York',
  loyalty: {
    // One point per whole dollar of merchandise (after the discount) on paid
    // orders. A customer's tier follows their current balance.
    tiers: [
      { name: 'silver', minPoints: 500, perks: { freeShippingOverCents: 4000 } },
      { name: 'gold', minPoints: 1500, perks: { freeShippingOverCents: 2500 } },
    ],
  },
  catalog: { cacheListings: true },
  bodyLimitBytes: 1_000_000,
  logRequests: false,
};

export function loadConfig(env = process.env) {
  const config = structuredClone(DEFAULTS);
  if (env.PORT !== undefined) config.port = toInt(env.PORT, DEFAULTS.port);
  if (env.SHOP_API_KEYS) config.apiKeys = parseApiKeys(env.SHOP_API_KEYS);
  if (env.SHOP_TAX_RATE_BPS !== undefined) {
    config.pricing.taxRateBps = toInt(env.SHOP_TAX_RATE_BPS, DEFAULTS.pricing.taxRateBps);
  }
  if (env.SHOP_TIME_ZONE) config.storeTimeZone = env.SHOP_TIME_ZONE;
  if (env.SHOP_CATALOG_CACHE === '0') config.catalog.cacheListings = false;
  config.logRequests = env.SHOP_LOG_REQUESTS === '1';
  return config;
}

// Merges one level deep: nested objects such as `pricing` can be overridden
// key by key, while `apiKeys` is replaced as a whole.
export function mergeConfig(base, overrides = {}) {
  const merged = { ...base };
  for (const [key, value] of Object.entries(overrides)) {
    if (key !== 'apiKeys' && isPlainObject(value) && isPlainObject(base[key])) {
      merged[key] = { ...base[key], ...value };
    } else {
      merged[key] = value;
    }
  }
  return merged;
}

// Format: "key:clientId:role,key2:clientId2:role2"
export function parseApiKeys(raw) {
  const keys = {};
  for (const entry of raw.split(',')) {
    const [key, clientId, role] = entry.trim().split(':');
    if (!key || !clientId || !role) {
      throw new Error(`Invalid SHOP_API_KEYS entry: "${entry}"`);
    }
    keys[key] = { clientId, role };
  }
  return keys;
}

function toInt(value, fallback) {
  const n = Number.parseInt(value, 10);
  return Number.isNaN(n) ? fallback : n;
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
