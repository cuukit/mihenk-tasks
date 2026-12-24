import { describe, expect, it } from 'vitest';
import { makeProduct } from '../../test/factories';
import { cartReducer, emptyCart } from './cartReducer';

describe('cartReducer', () => {
  const mug = makeProduct({ id: 'mug', name: 'Mug', price: 1800, stock: 3 });

  it('adds a product as a new line', () => {
    const state = cartReducer(emptyCart, { type: 'add', product: mug, quantity: 2 });
    expect(state.lines).toEqual([{ productId: 'mug', name: 'Mug', price: 1800, quantity: 2, stock: 3 }]);
  });

  it('merges repeated adds and caps them at stock', () => {
    let state = cartReducer(emptyCart, { type: 'add', product: mug, quantity: 2 });
    state = cartReducer(state, { type: 'add', product: mug, quantity: 2 });
    expect(state.lines).toHaveLength(1);
    expect(state.lines[0].quantity).toBe(3);
  });

  it('removes a line when its quantity drops to zero', () => {
    const state = cartReducer(
      cartReducer(emptyCart, { type: 'add', product: mug, quantity: 1 }),
      { type: 'setQuantity', productId: 'mug', quantity: 0 },
    );
    expect(state.lines).toEqual([]);
  });

  it('clears everything', () => {
    const state = cartReducer(cartReducer(emptyCart, { type: 'add', product: mug, quantity: 1 }), { type: 'clear' });
    expect(state).toEqual(emptyCart);
  });
});
