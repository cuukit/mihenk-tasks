// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createMemoryClient } from '../src/api/memoryClient';
import { FIXED_NOW, makeProduct } from '../src/test/factories';
import { renderApp } from '../src/test/renderApp';

function app(path: string) {
  const api = createMemoryClient({
    now: () => FIXED_NOW,
    products: [
      makeProduct({ id: 'half', name: 'Half Hamper', price: 2500, stock: 10 }),
      makeProduct({ id: 'almost', name: 'Almost Hamper', price: 4999, stock: 10 }),
    ],
  });
  return renderApp(path, { api });
}

const line = (label: RegExp) =>
  within(screen.getByRole('region', { name: 'Order summary' })).getByRole('row', { name: label });

async function addToCart(user: ReturnType<typeof app>['user'], name: string, extra: number) {
  await screen.findByRole('heading', { level: 1, name });
  for (let i = 0; i < extra; i++) {
    await user.click(screen.getByRole('button', { name: 'Increase quantity' }));
  }
  await user.click(screen.getByRole('button', { name: 'Add to cart' }));
  await user.click(screen.getByRole('link', { name: /^Cart/ }));
}

describe('free shipping threshold', () => {
  it('ships a cart of exactly $50.00 free on the cart page', async () => {
    const { user } = app('/products/half');
    await addToCart(user, 'Half Hamper', 1);

    expect(line(/^Subtotal/)).toHaveTextContent('$50.00');
    expect(line(/^Shipping/)).toHaveTextContent('Free');
    expect(line(/^Shipping/)).not.toHaveTextContent('$4.99');
    expect(line(/^Total/)).toHaveTextContent('$50.00');
    expect(screen.queryByText(/more to get free shipping/)).not.toBeInTheDocument();
  });

  it('ships a cart of exactly $50.00 free on the checkout page', async () => {
    const { user } = app('/products/half');
    await addToCart(user, 'Half Hamper', 1);
    await user.click(screen.getByRole('link', { name: 'Go to checkout' }));
    await screen.findByRole('heading', { name: 'Checkout' });

    expect(line(/^Shipping/)).toHaveTextContent('Free');
    expect(line(/^Total/)).toHaveTextContent('$50.00');
  });

  it('still charges shipping and shows the hint at $49.99', async () => {
    const { user } = app('/products/almost');
    await addToCart(user, 'Almost Hamper', 0);

    expect(line(/^Subtotal/)).toHaveTextContent('$49.99');
    expect(line(/^Shipping/)).toHaveTextContent('$4.99');
    expect(line(/^Total/)).toHaveTextContent('$54.98');
    expect(screen.getByText('Add $0.01 more to get free shipping.')).toBeInTheDocument();
  });

  it('still charges shipping when the cart drops below $50.00', async () => {
    const { user } = app('/products/half');
    await addToCart(user, 'Half Hamper', 1);

    await user.click(screen.getByRole('button', { name: 'Decrease quantity for half hamper' }));

    expect(line(/^Shipping/)).toHaveTextContent('$4.99');
    expect(line(/^Total/)).toHaveTextContent('$29.99');
    expect(screen.getByText('Add $25.00 more to get free shipping.')).toBeInTheDocument();
  });
});
