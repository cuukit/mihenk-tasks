import { parsePagination } from '../util/pagination.js';
import { ADMIN_ONLY, STOREFRONT } from './roles.js';

export function registerCategoryRoutes(router, { services, config }) {
  router.get('/categories', { roles: STOREFRONT }, ({ query }) => ({
    body: services.categories.list(parsePagination(query, config.pagination)),
  }));

  router.get('/categories/:id', { roles: STOREFRONT }, ({ params }) => ({
    body: services.categories.get(params.id),
  }));

  router.post('/categories', { roles: ADMIN_ONLY }, ({ body }) => ({
    status: 201,
    body: services.categories.create(body),
  }));
}
