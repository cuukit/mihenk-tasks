import { ADMIN_ONLY, STOREFRONT } from './roles.js';

export function registerInventoryRoutes(router, { services }) {
  router.get('/products/:id/stock', { roles: STOREFRONT }, ({ params }) => ({
    body: services.inventory.get(params.id),
  }));

  router.put('/products/:id/stock', { roles: ADMIN_ONLY }, ({ params, body }) => ({
    body: services.inventory.setOnHand(params.id, body),
  }));
}
