import { createOrderRepository } from './orderRepository.js';
import { createProductRepository } from './productRepository.js';
import { createStockRepository } from './stockRepository.js';

export function createRepositories(store) {
  return {
    orders: createOrderRepository(store),
    products: createProductRepository(store),
    stock: createStockRepository(store),
  };
}
