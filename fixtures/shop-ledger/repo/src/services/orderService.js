import { NotFoundError, UnprocessableError, ValidationError } from '../http/errors.js';
import { assertTransition, ORDER_STATUSES } from '../orders/lifecycle.js';
import { riskScoreFor } from '../orders/risk.js';
import { computeTotals, lineTotalCents } from '../pricing/totals.js';
import { paginate } from '../util/pagination.js';
import { noteSchema, orderSchema, paymentSchema, shipmentSchema } from '../validation/orderSchema.js';
import { validate } from '../validation/schema.js';
import { newestFirst } from './sorting.js';

// The amounts of a placed order (items, unit prices, shipping, tax, total) are
// what the customer agreed to at checkout. Only the status, its timestamps and
// the back office's note change afterwards.
export function createOrderService({ repos, clock, config, inventory }) {
  function get(id) {
    const order = repos.orders.get(id);
    if (!order) throw new NotFoundError(`Order ${id} not found`);
    return order;
  }

  function linesFor(items) {
    return items.map((item, i) => {
      const product = repos.products.get(item.productId);
      if (!product || !product.active) {
        throw new UnprocessableError('UNKNOWN_PRODUCT', `Product ${item.productId} is not available`, [
          { field: `items[${i}].productId`, message: 'is not an available product' },
        ]);
      }
      return {
        productId: product.id,
        sku: product.sku,
        name: product.name,
        quantity: item.quantity,
        unitPriceCents: product.priceCents,
      };
    });
  }

  function save(id, changes) {
    const now = clock.now().toISOString();
    return repos.orders.update(id, { ...changes, updatedAt: now });
  }

  return {
    get,

    list({ status, customerEmail } = {}, pagination) {
      if (status !== undefined && !ORDER_STATUSES.includes(status)) {
        throw new ValidationError('Invalid filter', [
          { field: 'status', message: `must be one of: ${ORDER_STATUSES.join(', ')}` },
        ]);
      }
      let orders = customerEmail !== undefined ? repos.orders.listByEmail(customerEmail) : repos.orders.list();
      if (status !== undefined) orders = orders.filter((o) => o.status === status);
      orders.sort(newestFirst);
      return paginate(orders, pagination);
    },

    create(input) {
      const data = validate(orderSchema, input);
      const lines = linesFor(data.items);
      const totals = computeTotals(lines, config.pricing);
      const items = lines.map((line) => ({ ...line, lineTotalCents: lineTotalCents(line) }));
      inventory.reserve(lines);

      const now = clock.now().toISOString();
      return repos.orders.insert({
        id: repos.orders.newId(),
        customerEmail: data.customerEmail,
        status: 'pending',
        items,
        ...totals,
        riskScore: riskScoreFor({ customerEmail: data.customerEmail, items, totalCents: totals.totalCents }),
        internalNote: null,
        createdAt: now,
        updatedAt: now,
      });
    },

    pay(id, input) {
      const { paymentRef } = validate(paymentSchema, input ?? {});
      const order = get(id);
      assertTransition(order, 'paid');
      inventory.commit(order.items);
      return save(id, { status: 'paid', paidAt: clock.now().toISOString(), paymentRef });
    },

    ship(id, input) {
      const { trackingNumber } = validate(shipmentSchema, input ?? {});
      const order = get(id);
      assertTransition(order, 'shipped');
      return save(id, { status: 'shipped', shippedAt: clock.now().toISOString(), trackingNumber });
    },

    deliver(id) {
      const order = get(id);
      assertTransition(order, 'delivered');
      return save(id, { status: 'delivered', deliveredAt: clock.now().toISOString() });
    },

    // `client` is the API client asking (see the apiKey middleware).
    cancel(id, client) {
      const order = get(id);
      assertTransition(order, 'cancelled');
      inventory.release(order.items);
      return save(id, { status: 'cancelled', cancelledAt: clock.now().toISOString(), cancelledBy: client.clientId });
    },

    setNote(id, input) {
      const { internalNote } = validate(noteSchema, input ?? {});
      get(id);
      return save(id, { internalNote });
    },
  };
}
