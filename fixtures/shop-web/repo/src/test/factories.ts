import type { Category, Order, Product } from '../api/types';

/** A fixed "now" so timestamps written by the memory API are predictable. */
export const FIXED_NOW = new Date('2026-03-05T14:30:00.000Z');

let sequence = 0;

export function makeProduct(overrides: Partial<Product> = {}): Product {
  sequence += 1;
  return {
    id: `t-${sequence}`,
    name: `Test product ${sequence}`,
    category: 'kitchen',
    price: 1000,
    stock: 10,
    rating: 4,
    description: 'A product made for tests.',
    active: true,
    featuredRank: sequence,
    updatedAt: '2026-02-01T10:00:00.000Z',
    ...overrides,
  };
}

export const testCategories: Category[] = [
  { id: 'kitchen', name: 'Kitchen' },
  { id: 'outdoor', name: 'Outdoor' },
  { id: 'stationery', name: 'Stationery' },
  { id: 'textiles', name: 'Textiles' },
  { id: 'lighting', name: 'Lighting' },
];

let orderSequence = 0;

/** An order as the API returns it; amounts add up unless overridden. */
export function makeOrder(overrides: Partial<Order> = {}): Order {
  orderSequence += 1;
  return {
    id: `ord_t${orderSequence}`,
    number: String(200000 + orderSequence),
    status: 'placed',
    customer: {
      fullName: 'Ada Lovelace',
      email: 'ada@example.com',
      address: '12 Analytical Row',
      city: 'Springfield',
      postalCode: '62704',
      country: 'US',
    },
    lines: [{ productId: 'p-104', name: 'Dot Grid Notebook', quantity: 1, unitPrice: 1400 }],
    subtotal: 1400,
    discount: 0,
    shipping: 499,
    total: 1899,
    placedAt: '2026-02-20T10:00:00.000Z',
    ...overrides,
  };
}
