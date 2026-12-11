// Bulk price update used by the back office's spreadsheet upload
// (POST /products/prices). Written for the first back office and kept as it
// was; the body format is shared with the warehouse tools.
//
//   { "prices": [{ "sku": "COF-ETH-250", "priceCents": 1450 }, ...] }
//
// Unknown SKUs are reported, not fatal: the spreadsheet often lists products
// that were never created here.
import { ValidationError } from '../http/errors.js';

var MAX_ROWS = 500;
var MAX_PRICE_CENTS = 10000000;

function rowErrors(row, i) {
  var errors = [];
  var field = 'prices[' + i + ']';
  if (row === null || typeof row !== 'object') {
    errors.push({ field: field, message: 'must be an object' });
    return errors;
  }
  if (typeof row.sku !== 'string' || row.sku === '') {
    errors.push({ field: field + '.sku', message: 'must be a SKU' });
  }
  if (!Number.isInteger(row.priceCents) || row.priceCents < 0 || row.priceCents > MAX_PRICE_CENTS) {
    errors.push({ field: field + '.priceCents', message: 'must be a whole number of cents' });
  }
  return errors;
}

export function importPrices(repos, clock, body) {
  if (!body || !Array.isArray(body.prices)) {
    throw new ValidationError('Validation failed', [{ field: 'prices', message: 'must be an array' }]);
  }
  if (body.prices.length > MAX_ROWS) {
    throw new ValidationError('Validation failed', [{ field: 'prices', message: 'must have at most ' + MAX_ROWS + ' rows' }]);
  }
  var errors = [];
  for (var i = 0; i < body.prices.length; i++) errors = errors.concat(rowErrors(body.prices[i], i));
  if (errors.length) throw new ValidationError('Validation failed', errors);

  var updated = [];
  var unchanged = [];
  var unknown = [];
  var now = clock.now().toISOString();
  for (var j = 0; j < body.prices.length; j++) {
    var row = body.prices[j];
    var product = repos.products.findBySku(row.sku);
    if (!product) {
      unknown.push(row.sku);
    } else if (product.priceCents === row.priceCents) {
      unchanged.push(product.id);
    } else {
      repos.products.update(product.id, { priceCents: row.priceCents, updatedAt: now });
      updated.push(product.id);
    }
  }
  return { updated: updated, unchanged: unchanged, unknown: unknown };
}
