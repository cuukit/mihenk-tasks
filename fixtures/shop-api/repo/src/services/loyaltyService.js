import { EVENTS } from '../events/bus.js';
import { NotFoundError } from '../http/errors.js';
import { applyPerks, perkErrors } from '../loyalty/perks.js';
import { pointsFor, tierFor } from '../loyalty/tiers.js';

export function createLoyaltyService({ repos, config, events }) {
  const tiers = config.loyalty.tiers;
  for (const tier of tiers) {
    const errors = perkErrors(tier.perks);
    if (errors.length > 0) throw new Error(`Invalid loyalty tier "${tier.name}": ${errors.join('; ')}`);
  }

  function tierOf(customerId) {
    return tierFor(repos.loyalty.getOrEmpty(customerId).points, tiers);
  }

  // The pricing settings that apply to this customer's checkout.
  function pricingFor(customerId) {
    return applyPerks(config.pricing, tierOf(customerId)?.perks);
  }

  function credit(order) {
    const account = repos.loyalty.getOrEmpty(order.customerId);
    const points = pointsFor(order);
    repos.loyalty.insert({
      ...account,
      points: account.points + points,
      entries: [...account.entries, { orderId: order.id, points }],
    });
  }

  // Takes back what the order earned, never more than the balance.
  function reverse(order) {
    const account = repos.loyalty.getOrEmpty(order.customerId);
    const earned = account.entries.filter((e) => e.orderId === order.id).reduce((sum, e) => sum + e.points, 0);
    if (earned === 0) return;
    repos.loyalty.insert({
      ...account,
      points: Math.max(0, account.points - earned),
      entries: [...account.entries, { orderId: order.id, points: -earned }],
    });
  }

  events.subscribe(EVENTS.orderPaid, ({ order }) => credit(order));
  events.subscribe(EVENTS.orderRefunded, ({ order }) => reverse(order));

  return {
    pricingFor,

    account(customerId) {
      if (!repos.customers.get(customerId)) throw new NotFoundError(`Customer ${customerId} not found`);
      const { points } = repos.loyalty.getOrEmpty(customerId);
      const tier = tierOf(customerId);
      return {
        customerId,
        points,
        tier: tier ? tier.name : null,
        freeShippingOverCents: pricingFor(customerId).freeShippingOverCents,
      };
    },
  };
}
