import { serializeOrder, serializeOrderPage } from '../serializers/order.js';
import { parsePagination } from '../util/pagination.js';
import { ADMIN_ONLY, STOREFRONT } from './roles.js';

export function registerOrderRoutes(router, { services, config }) {
  router.get('/orders', { roles: STOREFRONT }, ({ query }) => {
    const pagination = parsePagination(query, config.pagination);
    const filters = { status: query.status, customerEmail: query.customerEmail };
    return { body: serializeOrderPage(services.orders.list(filters, pagination)) };
  });

  router.get('/orders/:id', { roles: STOREFRONT }, ({ params }) => ({
    body: serializeOrder(services.orders.get(params.id)),
  }));

  router.post('/orders', { roles: STOREFRONT }, ({ body }) => ({
    status: 201,
    body: serializeOrder(services.orders.create(body)),
  }));

  router.post('/orders/:id/pay', { roles: STOREFRONT }, ({ params, body }) => ({
    body: serializeOrder(services.orders.pay(params.id, body)),
  }));

  router.post('/orders/:id/cancel', { roles: STOREFRONT }, ({ params, client }) => ({
    body: serializeOrder(services.orders.cancel(params.id, client)),
  }));

  router.post('/orders/:id/ship', { roles: ADMIN_ONLY }, ({ params, body }) => ({
    body: serializeOrder(services.orders.ship(params.id, body)),
  }));

  router.post('/orders/:id/deliver', { roles: ADMIN_ONLY }, ({ params }) => ({
    body: serializeOrder(services.orders.deliver(params.id)),
  }));

  router.patch('/orders/:id/note', { roles: ADMIN_ONLY }, ({ params, body }) => ({
    body: serializeOrder(services.orders.setNote(params.id, body)),
  }));
}
