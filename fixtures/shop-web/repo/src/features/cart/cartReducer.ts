import type { Product } from '../../api/types';

export interface CartLine {
  productId: string;
  name: string;
  /** Unit price in cents, as it was when the line was added. */
  price: number;
  quantity: number;
  /** Stock when added; caps the quantity stepper. The API checks again at checkout. */
  stock: number;
}

export interface CartState {
  lines: CartLine[];
}

export type CartAction =
  | { type: 'add'; product: Product; quantity: number }
  | { type: 'setQuantity'; productId: string; quantity: number }
  | { type: 'remove'; productId: string }
  | { type: 'clear' };

export const emptyCart: CartState = { lines: [] };

export function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'add': {
      const { product, quantity } = action;
      const existing = state.lines.find((line) => line.productId === product.id);
      if (existing) {
        return {
          lines: state.lines.map((line) =>
            line.productId === product.id
              ? { ...line, quantity: Math.min(line.quantity + quantity, product.stock), stock: product.stock }
              : line,
          ),
        };
      }
      return {
        lines: [
          ...state.lines,
          {
            productId: product.id,
            name: product.name,
            price: product.price,
            quantity: Math.min(quantity, product.stock),
            stock: product.stock,
          },
        ],
      };
    }
    case 'setQuantity':
      if (action.quantity <= 0) {
        return { lines: state.lines.filter((line) => line.productId !== action.productId) };
      }
      return {
        lines: state.lines.map((line) =>
          line.productId === action.productId
            ? { ...line, quantity: Math.min(action.quantity, line.stock) }
            : line,
        ),
      };
    case 'remove':
      return { lines: state.lines.filter((line) => line.productId !== action.productId) };
    case 'clear':
      return emptyCart;
    default:
      return state;
  }
}
