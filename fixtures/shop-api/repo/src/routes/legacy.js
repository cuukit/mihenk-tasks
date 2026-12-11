import { ADMIN_ONLY } from './roles.js';

// Routes the first back office still calls.
export function registerLegacyRoutes(router, { services }) {
  router.get('/v1/orders/:id/summary', { roles: ADMIN_ONLY }, ({ params }) => ({
    body: services.legacy.orderSummary(params.id),
  }));

  router.post('/products/prices', { roles: ADMIN_ONLY }, ({ body }) => ({
    body: services.legacy.importPrices(body),
  }));
}
