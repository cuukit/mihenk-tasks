import type { ApiClient } from './client';
import {
  categories as seedCategories,
  products as seedProducts,
  promotions as seedPromotions,
  reviews as seedReviews,
} from './seed';
import {
  ApiError,
  type Category,
  type CreateOrderInput,
  type Order,
  type OrderStatus,
  type Product,
  type Promotion,
  type Review,
} from './types';
import { FREE_SHIPPING_THRESHOLD, SHIPPING_FLAT_RATE } from '../features/cart/totals';

export interface MemorySeed {
  categories?: Category[];
  products?: Product[];
  promotions?: Promotion[];
  reviews?: Review[];
  /** Orders that exist before the app starts (admin and history tests). */
  orders?: Order[];
  /** Fixed clock for timestamps; tests pass one so output is stable. */
  now?: () => Date;
}

export interface MemoryClient extends ApiClient {
  /** Orders placed so far, for assertions in tests. */
  readonly orders: Order[];
}

const clone = <T>(value: T): T => structuredClone(value);

const NEXT_STATUS: Record<OrderStatus, OrderStatus[]> = {
  placed: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

/**
 * In-memory stand-in for shop-api. Used by `npm run dev` when VITE_API_URL is
 * not set, and by the test suite. Behaves like the real API where the app
 * depends on it (validation, stock checks, timestamps).
 */
export function createMemoryClient(seed: MemorySeed = {}): MemoryClient {
  const categories = clone(seed.categories ?? seedCategories);
  const products = clone(seed.products ?? seedProducts);
  const promotions = clone(seed.promotions ?? seedPromotions);
  const reviews = clone(seed.reviews ?? seedReviews);
  const now = seed.now ?? (() => new Date());
  const orders: Order[] = clone(seed.orders ?? []);

  const find = (id: string) => {
    const product = products.find((p) => p.id === id);
    if (!product) throw new ApiError(`Product ${id} not found`, 404);
    return product;
  };

  const findOrder = (id: string) => {
    const order = orders.find((o) => o.id === id);
    if (!order) throw new ApiError(`Order ${id} not found`, 404);
    return order;
  };

  const findPromotion = (code: string) =>
    promotions.find((p) => p.code === code.trim().toUpperCase()) ?? null;

  return {
    orders,
    async listCategories() {
      return clone(categories);
    },
    async listProducts() {
      return clone(products.filter((p) => p.active));
    },
    async listAllProducts() {
      return clone(products);
    },
    async getProduct(id) {
      return clone(find(id));
    },
    async updateProduct(id, patch) {
      const product = find(id);
      if (patch.name !== undefined && patch.name.trim() === '') {
        throw new ApiError('Name is required', 422);
      }
      if (patch.price !== undefined && (!Number.isInteger(patch.price) || patch.price < 0)) {
        throw new ApiError('Price must be a whole number of cents', 422);
      }
      if (patch.stock !== undefined && (!Number.isInteger(patch.stock) || patch.stock < 0)) {
        throw new ApiError('Stock must be a whole number', 422);
      }
      Object.assign(product, patch, { updatedAt: now().toISOString() });
      return clone(product);
    },
    async importStock(counts) {
      for (const count of counts) {
        find(count.productId);
        if (!Number.isInteger(count.stock) || count.stock < 0) {
          throw new ApiError(`Stock for ${count.productId} must be a whole number`, 422);
        }
      }
      const at = now().toISOString();
      return counts.map((count) => {
        const product = find(count.productId);
        Object.assign(product, { stock: count.stock, updatedAt: at });
        return clone(product);
      });
    },
    async getPromotion(code) {
      return clone(findPromotion(code));
    },
    async createOrder(input: CreateOrderInput) {
      if (input.lines.length === 0) throw new ApiError('Order has no lines', 422);
      const lines = input.lines.map((line) => {
        const product = find(line.productId);
        if (line.quantity > product.stock) {
          throw new ApiError(`Only ${product.stock} of ${product.name} left`, 409);
        }
        return { ...line, unitPrice: product.price, name: product.name };
      });
      const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
      const promotion = input.promoCode ? findPromotion(input.promoCode) : null;
      const discount = promotion ? Math.round((subtotal * promotion.percentOff) / 100) : 0;
      const shipping = subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FLAT_RATE;
      for (const line of lines) {
        find(line.productId).stock -= line.quantity;
      }
      const order: Order = {
        id: `ord_${orders.length + 1}`,
        number: String(100231 + orders.length),
        status: 'placed',
        customer: clone(input.customer),
        lines,
        subtotal,
        discount,
        shipping,
        total: subtotal - discount + shipping,
        placedAt: now().toISOString(),
      };
      orders.push(order);
      return clone(order);
    },
    async getOrder(id) {
      return clone(findOrder(id));
    },
    async listOrders() {
      return clone([...orders].sort((a, b) => b.placedAt.localeCompare(a.placedAt)));
    },
    async updateOrderStatus(id, status) {
      const order = findOrder(id);
      if (!NEXT_STATUS[order.status].includes(status)) {
        throw new ApiError(`An order that is ${order.status} cannot become ${status}`, 409);
      }
      order.status = status;
      return clone(order);
    },
    async listReviews(productId) {
      find(productId);
      return clone(
        reviews.filter((r) => r.productId === productId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      );
    },
    async createReview(input) {
      find(input.productId);
      if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
        throw new ApiError('Rating must be 1 to 5 stars', 422);
      }
      if (input.author.trim() === '' || input.body.trim() === '') {
        throw new ApiError('Name and review are required', 422);
      }
      const review: Review = {
        ...input,
        author: input.author.trim(),
        title: input.title.trim(),
        body: input.body.trim(),
        id: `rev_${reviews.length + 1}`,
        createdAt: now().toISOString(),
      };
      reviews.push(review);
      return clone(review);
    },
  };
}
