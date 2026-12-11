import { ADMIN_ONLY, STOREFRONT } from './roles.js';

export function registerInventoryRoutes(router, { services }) {
  router.get('/inventory/:productId', { roles: STOREFRONT }, ({ params }) => ({
    body: services.inventory.get(params.productId),
  }));

  router.put('/inventory/:productId', { roles: ADMIN_ONLY }, ({ params, body }) => ({
    body: services.inventory.setOnHand(params.productId, body),
  }));
}
