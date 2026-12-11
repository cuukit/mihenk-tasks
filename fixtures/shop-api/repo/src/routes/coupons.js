import { parsePagination } from '../util/pagination.js';
import { ADMIN_ONLY, STOREFRONT } from './roles.js';

export function registerCouponRoutes(router, { services, config }) {
  router.get('/coupons', { roles: ADMIN_ONLY }, ({ query }) => ({
    body: services.coupons.list(parsePagination(query, config.pagination)),
  }));

  router.get('/coupons/:code', { roles: STOREFRONT }, ({ params }) => ({
    body: services.coupons.get(params.code),
  }));

  router.post('/coupons', { roles: ADMIN_ONLY }, ({ body }) => ({
    status: 201,
    body: services.coupons.create(body),
  }));

  router.post('/coupons/:code/preview', { roles: STOREFRONT }, ({ params, body }) => ({
    body: services.coupons.preview(params.code, body),
  }));
}
