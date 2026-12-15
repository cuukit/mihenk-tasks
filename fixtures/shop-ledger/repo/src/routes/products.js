import { parsePagination } from '../util/pagination.js';
import { ADMIN_ONLY, STOREFRONT } from './roles.js';

export function registerProductRoutes(router, { services, config }) {
  router.get('/products', { roles: STOREFRONT }, ({ query }) => {
    const pagination = parsePagination(query, config.pagination);
    return { body: services.products.list({ q: query.q }, pagination) };
  });

  router.get('/products/:id', { roles: STOREFRONT }, ({ params }) => ({
    body: services.products.get(params.id),
  }));

  router.post('/products', { roles: ADMIN_ONLY }, ({ body }) => ({
    status: 201,
    body: services.products.create(body),
  }));

  router.patch('/products/:id', { roles: ADMIN_ONLY }, ({ params, body }) => ({
    body: services.products.update(params.id, body),
  }));
}
