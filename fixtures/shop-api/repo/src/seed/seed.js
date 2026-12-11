import { CATEGORIES, PRODUCTS } from './data/catalog.js';
import { COUPONS } from './data/coupons.js';
import { CUSTOMERS } from './data/customers.js';

// Goes through the services so seed data obeys the same rules as API input.
export function seedStore(services) {
  const categoryIds = new Map();
  for (const category of CATEGORIES) {
    const created = services.categories.create(category);
    categoryIds.set(created.slug, created.id);
  }
  for (const { category, ...product } of PRODUCTS) {
    services.products.create({ ...product, categoryId: categoryIds.get(category) });
  }
  for (const customer of CUSTOMERS) services.customers.create(customer);
  for (const coupon of COUPONS) services.coupons.create(coupon);
}
