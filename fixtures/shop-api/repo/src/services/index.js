import { createCatalogCache } from '../catalog/catalogCache.js';
import { createEventBus } from '../events/bus.js';
import { orderSummary } from '../legacy/orderSummary.js';
import { importPrices } from '../legacy/priceImport.js';
import { createStoreCalendar } from '../util/storeCalendar.js';
import { createAuditService } from './auditService.js';
import { createCatalogService } from './catalogService.js';
import { createCategoryService } from './categoryService.js';
import { createCouponService } from './couponService.js';
import { createCustomerService } from './customerService.js';
import { createInventoryService } from './inventoryService.js';
import { createLoyaltyService } from './loyaltyService.js';
import { createOrderService } from './orderService.js';
import { createProductService } from './productService.js';
import { createReportService } from './reportService.js';

export function createServices({ repos, clock, config, events = createEventBus() }) {
  const calendar = createStoreCalendar({ timeZone: config.storeTimeZone, clock });
  const catalog = createCatalogCache({ repos, events, enabled: config.catalog.cacheListings });
  const inventory = createInventoryService({ repos });
  const coupons = createCouponService({ repos, clock });
  const loyalty = createLoyaltyService({ repos, config, events });
  const audit = createAuditService({ repos, clock, events });
  return {
    audit,
    catalog: createCatalogService({ repos, catalog, clock }),
    catalogCache: catalog,
    calendar,
    categories: createCategoryService({ repos, clock }),
    coupons,
    customers: createCustomerService({ repos, clock }),
    inventory,
    // Kept from the first back office; see the modules for why.
    legacy: {
      importPrices: (body) => importPrices(repos, clock, body),
      orderSummary: (id) => orderSummary(repos, id),
    },
    loyalty,
    orders: createOrderService({ repos, clock, config, inventory, coupons, loyalty, events }),
    products: createProductService({ repos, clock, catalog, events }),
    reports: createReportService({ repos, clock, calendar, catalog }),
  };
}
