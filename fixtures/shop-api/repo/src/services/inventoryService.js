import { ConflictError, NotFoundError } from '../http/errors.js';
import { validate } from '../validation/schema.js';
import { stockLevelSchema } from '../validation/inventorySchema.js';

// Stock is tracked per product as `onHand` (physically in the warehouse) and
// `reserved` (promised to pending orders). available = onHand - reserved.
//
// TODO: reservations never expire, so an abandoned pending order holds its
// stock until someone cancels it.
export function createInventoryService({ repos }) {
  function view(stock) {
    return { ...stock, available: stock.onHand - stock.reserved };
  }

  function quantitiesByProduct(lines) {
    const totals = new Map();
    for (const line of lines) {
      totals.set(line.productId, (totals.get(line.productId) ?? 0) + line.quantity);
    }
    return totals;
  }

  return {
    get(productId) {
      if (!repos.products.get(productId)) throw new NotFoundError(`Product ${productId} not found`);
      return view(repos.stock.getOrEmpty(productId));
    },

    setOnHand(productId, input) {
      if (!repos.products.get(productId)) throw new NotFoundError(`Product ${productId} not found`);
      const { onHand } = validate(stockLevelSchema, input);
      const stock = repos.stock.getOrEmpty(productId);
      if (onHand < stock.reserved) {
        throw new ConflictError(
          'STOCK_BELOW_RESERVED',
          `${stock.reserved} unit(s) are reserved by pending orders; onHand cannot go below that`,
        );
      }
      return view(repos.stock.insert({ ...stock, onHand }));
    },

    // All or nothing: either every line is reserved or none is.
    reserve(lines) {
      const wanted = quantitiesByProduct(lines);
      const shortages = [];
      for (const [productId, requested] of wanted) {
        const stock = repos.stock.getOrEmpty(productId);
        const available = stock.onHand - stock.reserved;
        if (requested > available) shortages.push({ productId, requested, available });
      }
      if (shortages.length > 0) {
        throw new ConflictError('INSUFFICIENT_STOCK', 'Not enough stock for some items', shortages);
      }
      for (const [productId, requested] of wanted) {
        const stock = repos.stock.getOrEmpty(productId);
        repos.stock.insert({ ...stock, reserved: stock.reserved + requested });
      }
    },

    release(lines) {
      for (const [productId, quantity] of quantitiesByProduct(lines)) {
        const stock = repos.stock.getOrEmpty(productId);
        repos.stock.insert({ ...stock, reserved: Math.max(0, stock.reserved - quantity) });
      }
    },

    // Units of a refunded order that came back to the warehouse.
    restock(lines) {
      for (const [productId, quantity] of quantitiesByProduct(lines)) {
        const stock = repos.stock.getOrEmpty(productId);
        repos.stock.insert({ ...stock, onHand: stock.onHand + quantity });
      }
    },

    // Reserved units leave the warehouse when the order is paid.
    commit(lines) {
      for (const [productId, quantity] of quantitiesByProduct(lines)) {
        const stock = repos.stock.getOrEmpty(productId);
        repos.stock.insert({
          ...stock,
          onHand: stock.onHand - quantity,
          reserved: Math.max(0, stock.reserved - quantity),
        });
      }
    },
  };
}
