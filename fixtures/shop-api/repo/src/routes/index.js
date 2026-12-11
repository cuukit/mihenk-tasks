import { Router } from '../http/router.js';
import { registerAuditRoutes } from './audit.js';
import { makeCatalogReadsConditional, registerCatalogRoutes } from './catalog.js';
import { registerCategoryRoutes } from './categories.js';
import { registerCouponRoutes } from './coupons.js';
import { registerCustomerRoutes } from './customers.js';
import { registerHealthRoutes } from './health.js';
import { registerInventoryRoutes } from './inventory.js';
import { registerLegacyRoutes } from './legacy.js';
import { registerLoyaltyRoutes } from './loyalty.js';
import { registerOrderRoutes } from './orders.js';
import { registerProductRoutes } from './products.js';
import { registerReportRoutes } from './reports.js';

export function buildRouter(deps) {
  const router = new Router();
  registerHealthRoutes(router, deps);
  registerCategoryRoutes(router, deps);
  registerProductRoutes(router, deps);
  registerCustomerRoutes(router, deps);
  registerOrderRoutes(router, deps);
  registerCouponRoutes(router, deps);
  registerInventoryRoutes(router, deps);
  registerCatalogRoutes(router, deps);
  registerLoyaltyRoutes(router, deps);
  registerReportRoutes(router, deps);
  registerLegacyRoutes(router, deps);
  registerAuditRoutes(router, deps);
  makeCatalogReadsConditional(router, deps, ['/products', '/catalog/summary']);
  return router;
}
