// Configuration is read once at startup. Everything that differs between
// environments lives here; services receive the parts they need.

const DEFAULT_API_KEYS = {
  'dev-admin-key': { clientId: 'backoffice', role: 'admin' },
  'dev-storefront-key': { clientId: 'storefront', role: 'storefront' },
};

const DEFAULTS = {
  port: 4340,
  apiKeys: DEFAULT_API_KEYS,
  pagination: { defaultLimit: 20, maxLimit: 100 },
  pricing: {
    // Basis points: 800 = 8%.
    taxRateBps: 800,
    shippingFlatCents: 499,
    freeShippingOverCents: 5000,
  },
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
