import type { ApiClient } from './client';
import { ApiError } from './types';

async function request<T>(baseUrl: string, path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  });
  if (response.status === 404 && path.startsWith('/promotions/')) {
    return null as T;
  }
  if (!response.ok) {
    let message = response.statusText;
    try {
      const body = (await response.json()) as { message?: string };
      message = body.message ?? message;
    } catch {
      // Not JSON; keep the status text.
    }
    throw new ApiError(message, response.status);
  }
  return (await response.json()) as T;
}

export function createHttpClient(baseUrl: string): ApiClient {
  const get = <T>(path: string) => request<T>(baseUrl, path);
  return {
    listCategories: () => get('/categories'),
    listProducts: () => get('/products?active=true'),
    listAllProducts: () => get('/products'),
    getProduct: (id) => get(`/products/${encodeURIComponent(id)}`),
    updateProduct: (id, patch) =>
      request(baseUrl, `/products/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      }),
    importStock: (counts) => request(baseUrl, '/products/stock', { method: 'POST', body: JSON.stringify(counts) }),
    getPromotion: (code) => get(`/promotions/${encodeURIComponent(code)}`),
    createOrder: (input) =>
      request(baseUrl, '/orders', { method: 'POST', body: JSON.stringify(input) }),
    getOrder: (id) => get(`/orders/${encodeURIComponent(id)}`),
    listOrders: () => get('/orders'),
    updateOrderStatus: (id, status) =>
      request(baseUrl, `/orders/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
    listReviews: (productId) => get(`/products/${encodeURIComponent(productId)}/reviews`),
    createReview: (input) =>
      request(baseUrl, `/products/${encodeURIComponent(input.productId)}/reviews`, {
        method: 'POST',
        body: JSON.stringify(input),
      }),
  };
}
