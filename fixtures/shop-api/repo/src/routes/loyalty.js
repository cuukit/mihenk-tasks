import { STOREFRONT } from './roles.js';

export function registerLoyaltyRoutes(router, { services }) {
  router.get('/customers/:id/loyalty', { roles: STOREFRONT }, ({ params }) => ({
    body: services.loyalty.account(params.id),
  }));
}
