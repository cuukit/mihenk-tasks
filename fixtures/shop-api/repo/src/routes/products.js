import { parsePagination } from '../util/pagination.js';
import { ADMIN_ONLY, STOREFRONT } from './roles.js';

export function registerProductRoutes(router, { services, config }) {
  router.get('/products', { roles: STOREFRONT }, ({ query }) => {
    const pagination = parsePagination(query, config.pagination);
    const filters = { category: query.category, q: query.q };
    return { body: services.products.list(filters, pagination) };
  });

  router.get('/products/by-slug/:slug', { roles: STOREFRONT }, ({ params }) => ({
    body: services.products.getBySlug(params.slug),
  }));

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

  router.delete('/products/:id', { roles: ADMIN_ONLY }, ({ params }) => {
    services.products.archive(params.id);
    return { status: 204 };
  });
}
