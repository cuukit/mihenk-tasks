import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { cartReducer, emptyCart, type CartAction, type CartState } from './cartReducer';
import { computeTotals, type CartTotals } from './totals';

const STORAGE_KEY = 'shop-web:cart:v2';

interface CartContextValue {
  cart: CartState;
  totals: CartTotals;
  dispatch: (action: CartAction) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  // useLocalStorage + reducer rather than useReducer so the cart survives reloads.
  const [cart, setCart] = useLocalStorage<CartState>(STORAGE_KEY, emptyCart);

  const dispatch = useCallback(
    (action: CartAction) => setCart((current) => cartReducer(current, action)),
    [setCart],
  );

  const value = useMemo(() => ({ cart, totals: computeTotals(cart.lines), dispatch }), [cart, dispatch]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const value = useContext(CartContext);
  if (!value) throw new Error('useCart must be used inside <CartProvider>');
  return value;
}
