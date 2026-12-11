import { parsePagination } from '../util/pagination.js';
import { STOREFRONT } from './roles.js';

export function registerCustomerRoutes(router, { services, config }) {
  router.get('/customers', { roles: STOREFRONT }, ({ query }) => {
    const pagination = parsePagination(query, config.pagination);
    return { body: services.customers.list({ email: query.email }, pagination) };
  });

  router.get('/customers/:id', { roles: STOREFRONT }, ({ params }) => ({
    body: services.customers.get(params.id),
  }));

  router.post('/customers', { roles: STOREFRONT }, ({ body }) => ({
    status: 201,
    body: services.customers.create(body),
  }));

  router.patch('/customers/:id', { roles: STOREFRONT }, ({ params, body }) => ({
    body: services.customers.update(params.id, body),
  }));
}
