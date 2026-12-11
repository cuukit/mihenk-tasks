import { parsePagination } from '../util/pagination.js';
import { renderReceipt } from '../notifications/receipt.js';
import { ADMIN_ONLY, STOREFRONT } from './roles.js';

export function registerOrderRoutes(router, { services, config }) {
  router.get('/orders', { roles: STOREFRONT }, ({ query }) => {
    const pagination = parsePagination(query, config.pagination);
    const filters = { customerId: query.customerId, status: query.status };
    return { body: services.orders.list(filters, pagination) };
  });

  router.get('/orders/:id', { roles: STOREFRONT }, ({ params }) => ({
    body: services.orders.get(params.id),
  }));

  router.post('/orders', { roles: STOREFRONT }, ({ body }) => ({
    status: 201,
    body: services.orders.create(body),
  }));

  router.get('/orders/:id/receipt', { roles: STOREFRONT }, ({ params }) => ({
    text: renderReceipt(services.orders.get(params.id), { timeZone: config.storeTimeZone }),
  }));

  router.get('/orders/:id/refunds', { roles: ADMIN_ONLY }, ({ params }) => ({
    body: services.orders.refundsFor(params.id),
  }));

  router.post('/cart/quote', { roles: STOREFRONT }, ({ body }) => ({
    body: services.orders.quote(body),
  }));

  router.post('/orders/:id/pay', { roles: STOREFRONT }, ({ params }) => ({
    body: services.orders.pay(params.id),
  }));

  router.post('/orders/:id/cancel', { roles: STOREFRONT }, ({ params }) => ({
    body: services.orders.cancel(params.id),
  }));

  router.post('/orders/:id/refund', { roles: ADMIN_ONLY }, ({ params, body }) => ({
    body: services.orders.refund(params.id, body),
  }));
}
