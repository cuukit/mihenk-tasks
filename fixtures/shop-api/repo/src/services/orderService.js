import { EVENTS } from '../events/bus.js';
import { ConflictError, NotFoundError, UnprocessableError, ValidationError } from '../http/errors.js';
import { computeTotals, lineTotalCents, subtotalFor } from '../pricing/cart.js';
import { checkCouponUsable } from '../pricing/discounts.js';
import { paginate } from '../util/pagination.js';
import { orderSchema, refundSchema } from '../validation/orderSchema.js';
import { validate } from '../validation/schema.js';
import { newestFirst } from './sorting.js';

export const ORDER_STATUSES = ['pending', 'paid', 'cancelled', 'refunded'];

// The amounts of a placed order (items, unit prices, discount, shipping, tax
// and total) are what the customer agreed to at checkout and what finance
// reconciles payments against. Only the status and its timestamps change. See
// "Order amounts" in CONTRIBUTING.md.
export function createOrderService({ repos, clock, config, inventory, coupons, loyalty, events }) {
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

  function discountFor(coupon, subtotalCents) {
    switch (coupon.type) {
      case 'percent':
        return Math.floor((subtotalCents * coupon.value) / 100);
      case 'fixed':
        return subtotalCents < coupon.value ? subtotalCents : coupon.value;
      default:
        throw new Error(`Unsupported coupon type: ${coupon.type}`);
    }
  }

  function transition(id, from, to) {
    const order = get(id);
    if (order.status !== from) {
      throw new ConflictError('INVALID_STATE', `Order ${id} is ${order.status}; only ${from} orders can become ${to}`);
    }
    return order;
  }

  const service = {
    get,

    list({ customerId, status } = {}, pagination) {
      if (status !== undefined && !ORDER_STATUSES.includes(status)) {
        throw new ValidationError('Invalid filter', [
          { field: 'status', message: `must be one of: ${ORDER_STATUSES.join(', ')}` },
        ]);
      }
      let orders = customerId !== undefined ? repos.orders.listByCustomer(customerId) : repos.orders.list();
      if (status !== undefined) orders = orders.filter((o) => o.status === status);
      orders.sort(newestFirst);
      return paginate(orders, pagination);
    },

    // The cart quote is checkout stopped before anything is reserved, so the
    // two can never disagree.
    quote(input) {
      return service.create(input, { dryRun: true });
    },

    create(input, { dryRun = false } = {}) {
      const data = validate(orderSchema, input);
      if (!repos.customers.get(data.customerId)) {
        throw new UnprocessableError('UNKNOWN_CUSTOMER', `Customer ${data.customerId} does not exist`, [
          { field: 'customerId', message: 'does not exist' },
        ]);
      }
      const lines = linesFor(data.items);
      const subtotalCents = subtotalFor(lines);

      let coupon = null;
      let discountCents = 0;
      if (data.couponCode !== undefined) {
        coupon = repos.coupons.get(data.couponCode.toUpperCase());
        if (!coupon) {
          throw new UnprocessableError('UNKNOWN_COUPON', `Coupon ${data.couponCode} does not exist`, [
            { field: 'couponCode', message: 'does not exist' },
          ]);
        }
        checkCouponUsable(coupon, subtotalCents, clock.now());
        discountCents = discountFor(coupon, subtotalCents);
      }

      const totals = computeTotals({ lines, discountCents }, loyalty.pricingFor(data.customerId));
      const items = lines.map((line) => ({ ...line, lineTotalCents: lineTotalCents(line) }));
      if (dryRun) {
        return { customerId: data.customerId, items, couponCode: coupon ? coupon.code : null, ...totals };
      }
      inventory.reserve(lines);
      if (coupon) coupons.redeem(coupon.code);

      const now = clock.now().toISOString();
      const order = repos.orders.insert({
        id: repos.orders.newId(),
        customerId: data.customerId,
        status: 'pending',
        items,
        couponCode: coupon ? coupon.code : null,
        ...totals,
        createdAt: now,
        updatedAt: now,
      });
      events.publish(EVENTS.orderPlaced, { order });
      return order;
    },

    pay(id) {
      const order = transition(id, 'pending', 'paid');
      inventory.commit(order.items);
      const now = clock.now().toISOString();
      const paid = repos.orders.update(id, { status: 'paid', paidAt: now, updatedAt: now });
      events.publish(EVENTS.orderPaid, { order: paid });
      return paid;
    },

    cancel(id) {
      const order = transition(id, 'pending', 'cancelled');
      inventory.release(order.items);
      const now = clock.now().toISOString();
      const cancelled = repos.orders.update(id, { status: 'cancelled', cancelledAt: now, updatedAt: now });
      events.publish(EVENTS.orderCancelled, { order: cancelled });
      return cancelled;
    },

    // Paid orders only. The refund is a record of its own; the order keeps the
    // amounts it was placed with.
    refund(id, input) {
      const options = input === undefined ? {} : validate(refundSchema, input);
      const order = transition(id, 'paid', 'refunded');
      const now = clock.now().toISOString();
      const refund = repos.refunds.insert({
        id: repos.refunds.newId(),
        orderId: id,
        amountCents: order.totalCents,
        reason: options.reason ?? null,
        restocked: options.restock === true,
        createdAt: now,
      });
      if (refund.restocked) inventory.restock(order.items);
      const refunded = repos.orders.update(id, { status: 'refunded', refundedAt: now, updatedAt: now });
      events.publish(EVENTS.orderRefunded, { order: refunded, refund });
      return refunded;
    },

    refundsFor(id) {
      get(id);
      return { items: repos.refunds.listByOrder(id) };
    },
  };
  return service;
}
