import { Router } from '../http/router.js';
import { registerExportRoutes } from './exports.js';
import { registerHealthRoutes } from './health.js';
import { registerInventoryRoutes } from './inventory.js';
import { registerOrderRoutes } from './orders.js';
import { registerProductRoutes } from './products.js';

export function buildRouter(deps) {
  const router = new Router();
  registerHealthRoutes(router, deps);
  registerProductRoutes(router, deps);
  registerInventoryRoutes(router, deps);
  registerOrderRoutes(router, deps);
  registerExportRoutes(router, deps);
  return router;
}
