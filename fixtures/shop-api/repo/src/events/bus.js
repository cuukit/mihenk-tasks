// Domain events decouple the services that change data from the modules that
// react to it (the catalog cache, loyalty points). Delivery is synchronous:
// when publish() returns, every subscriber has run, so a response never goes
// out before the read models have caught up.
export function createEventBus() {
  const subscribers = new Map();

  return {
    subscribe(type, handler) {
      if (!subscribers.has(type)) subscribers.set(type, []);
      subscribers.get(type).push(handler);
      return () => {
        const list = subscribers.get(type);
        list.splice(list.indexOf(handler), 1);
      };
    },

    publish(type, payload) {
      for (const handler of [...(subscribers.get(type) ?? [])]) handler(payload);
    },

    subscriberCount(type) {
      return subscribers.get(type)?.length ?? 0;
    },
  };
}

export const EVENTS = {
  productCreated: 'product.created',
  productUpdated: 'product.updated',
  productArchived: 'product.archived',
  orderPlaced: 'order.placed',
  orderPaid: 'order.paid',
  orderCancelled: 'order.cancelled',
  orderRefunded: 'order.refunded',
};
