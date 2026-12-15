import { createExportService } from './exportService.js';
import { createInventoryService } from './inventoryService.js';
import { createOrderService } from './orderService.js';
import { createProductService } from './productService.js';

export function createServices({ repos, clock, config }) {
  const inventory = createInventoryService({ repos });
  return {
    exports: createExportService({ repos }),
    inventory,
    orders: createOrderService({ repos, clock, config, inventory }),
    products: createProductService({ repos, clock }),
  };
}
