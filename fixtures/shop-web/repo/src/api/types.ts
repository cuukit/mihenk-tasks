/**
 * Shapes served by shop-api. This file mirrors the backend's OpenAPI schema
 * (shop-api v3.4, last synced 2026-11-20). The backend team owns the schema;
 * see CONTRIBUTING.md before changing anything here.
 */

export type CategoryId = 'kitchen' | 'outdoor' | 'stationery' | 'textiles' | 'lighting';

export interface Category {
  id: CategoryId;
  name: string;
}

export interface Product {
  id: string;
  name: string;
  category: CategoryId;
  /** Unit price in cents. */
  price: number;
  /** Units on hand. The API rejects orders above it. */
  stock: number;
  /** Average review score, 0–5, one decimal. */
  rating: number;
  description: string;
  /** Hidden products stay in the admin table but not in the storefront. */
  active: boolean;
  /** Position in the "Featured" ordering; lower comes first. */
  featuredRank: number;
  /** ISO 8601 timestamp, UTC. */
  updatedAt: string;
}

/** One line of a stock count: the warehouse's figure for a product. */
export interface StockCount {
  productId: string;
  stock: number;
}

export type ProductPatch = Partial<Pick<Product, 'name' | 'price' | 'stock' | 'active'>>;

export interface Promotion {
  code: string;
  /** Whole percent taken off the merchandise subtotal. */
  percentOff: number;
}

export interface OrderLine {
  productId: string;
  quantity: number;
}

export interface Customer {
  fullName: string;
  email: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
}

export interface CreateOrderInput {
  customer: Customer;
  lines: OrderLine[];
  /** Optional promotion code; the API applies it again server-side. */
  promoCode?: string;
}

export type OrderStatus = 'placed' | 'shipped' | 'delivered' | 'cancelled';

export interface Order {
  id: string;
  number: string;
  status: OrderStatus;
  customer: Customer;
  lines: Array<OrderLine & { unitPrice: number; name: string }>;
  /** All amounts in cents. */
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  /** ISO 8601 timestamp, UTC. */
  placedAt: string;
}

export interface Review {
  id: string;
  productId: string;
  author: string;
  /** Whole stars, 1–5. */
  rating: number;
  title: string;
  body: string;
  /** ISO 8601 timestamp, UTC. */
  createdAt: string;
}

export type CreateReviewInput = Pick<Review, 'productId' | 'author' | 'rating' | 'title' | 'body'>;

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}
