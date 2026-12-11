import { createAuditRepository } from './auditRepository.js';
import { createCategoryRepository } from './categoryRepository.js';
import { createCouponRepository } from './couponRepository.js';
import { createCustomerRepository } from './customerRepository.js';
import { createOrderRepository } from './orderRepository.js';
import { createLoyaltyRepository } from './loyaltyRepository.js';
import { createProductRepository } from './productRepository.js';
import { createRefundRepository } from './refundRepository.js';
import { createStockRepository } from './stockRepository.js';

export function createRepositories(store) {
  return {
    audit: createAuditRepository(store),
    categories: createCategoryRepository(store),
    coupons: createCouponRepository(store),
    customers: createCustomerRepository(store),
    orders: createOrderRepository(store),
    loyalty: createLoyaltyRepository(store),
    products: createProductRepository(store),
    refunds: createRefundRepository(store),
    stock: createStockRepository(store),
  };
}
