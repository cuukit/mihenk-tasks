import { createContext, createElement, useContext, type ReactNode } from 'react';
import type {
  Category,
  CreateOrderInput,
  CreateReviewInput,
  Order,
  OrderStatus,
  Product,
  ProductPatch,
  StockCount,
  Promotion,
  Review,
} from './types';

/**
 * Everything the app asks of shop-api goes through this interface. Components
 * get it from `useApi()`; never import a concrete client in a component.
 */
export interface ApiClient {
  listCategories(): Promise<Category[]>;
  /** Storefront listing: active products only. */
  listProducts(): Promise<Product[]>;
  /** Admin listing: every product, hidden ones included. */
  listAllProducts(): Promise<Product[]>;
  getProduct(id: string): Promise<Product>;
  updateProduct(id: string, patch: ProductPatch): Promise<Product>;
  /** Admin only: sets stock for many products at once (the weekly warehouse count). Resolves to the updated products. */
  importStock(counts: StockCount[]): Promise<Product[]>;
  /** Resolves to null when the code is unknown or expired. */
  getPromotion(code: string): Promise<Promotion | null>;
  createOrder(input: CreateOrderInput): Promise<Order>;
  getOrder(id: string): Promise<Order>;
  /**
   * Admin only: every order, newest first. shop-api answers 403 to storefront
   * sessions, so storefront pages must not call it.
   */
  listOrders(): Promise<Order[]>;
  /** Admin only: moves an order along (placed → shipped → delivered) or cancels it. */
  updateOrderStatus(id: string, status: OrderStatus): Promise<Order>;
  /** Newest first. */
  listReviews(productId: string): Promise<Review[]>;
  createReview(input: CreateReviewInput): Promise<Review>;
}

const ApiContext = createContext<ApiClient | null>(null);

export function ApiProvider({ client, children }: { client: ApiClient; children: ReactNode }) {
  return createElement(ApiContext.Provider, { value: client }, children);
}

export function useApi(): ApiClient {
  const client = useContext(ApiContext);
  if (!client) {
    throw new Error('useApi must be used inside <ApiProvider>');
  }
  return client;
}
