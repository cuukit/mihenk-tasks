import type { CartLine } from './cartReducer';

/** Free-shipping threshold on the merchandise subtotal, in cents. */
export const FREE_SHIPPING_THRESHOLD = 5000;
export const SHIPPING_FLAT_RATE = 499;

export interface CartTotals {
  itemCount: number;
  subtotal: number;
  shipping: number;
  total: number;
  /** How much more qualifies the cart for free shipping; 0 once it does. */
  freeShippingRemaining: number;
}

export function computeTotals(lines: CartLine[]): CartTotals {
  const itemCount = lines.reduce((count, line) => count + line.quantity, 0);
  const subtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
  if (itemCount === 0) {
    return { itemCount, subtotal: 0, shipping: 0, total: 0, freeShippingRemaining: FREE_SHIPPING_THRESHOLD };
  }
  const freeShipping = subtotal > FREE_SHIPPING_THRESHOLD;
  const shipping = freeShipping ? 0 : SHIPPING_FLAT_RATE;
  return {
    itemCount,
    subtotal,
    shipping,
    total: subtotal + shipping,
    freeShippingRemaining: Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal),
  };
}
