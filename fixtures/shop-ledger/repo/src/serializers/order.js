// Shapes an order for API responses. Every route that returns an order, or a
// list of them, goes through here.
export function serializeOrder(order) {
  return {
    ...order,
    items: order.items.map((item) => ({ ...item })),
    itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
  };
}

export function serializeOrderPage(page) {
  return { ...page, items: page.items.map(serializeOrder) };
}
