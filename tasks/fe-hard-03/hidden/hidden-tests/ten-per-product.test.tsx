// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createMemoryClient } from '../src/api/memoryClient';
import { FIXED_NOW, makeOrder, makeProduct } from '../src/test/factories';
import { renderApp } from '../src/test/renderApp';

const skillet = makeProduct({ id: 'skillet', name: 'Cast Iron Skillet', price: 4900, stock: 50, featuredRank: 1 });
const lamp = makeProduct({ id: 'lamp', name: 'Desk Lamp', price: 12900, stock: 4, featuredRank: 2 });
const mug = makeProduct({ id: 'mug', name: 'Camp Mug', price: 1800, stock: 30, featuredRank: 3 });

function app(path: string) {
  const api = createMemoryClient({
    now: () => FIXED_NOW,
    products: [skillet, lamp, mug],
    orders: [
      makeOrder({
        id: 'ord_big',
        number: '100512',
        lines: [
          { productId: 'skillet', name: 'Cast Iron Skillet', quantity: 12, unitPrice: 4900 },
          { productId: 'mug', name: 'Camp Mug', quantity: 2, unitPrice: 1800 },
        ],
      }),
    ],
  });
  return renderApp(path, { api });
}

type User = ReturnType<typeof app>['user'];

const cartQuantity = (name: string) => screen.getByRole('spinbutton', { name: `Quantity for ${name}` });

async function openCart(user: User) {
  await user.click(screen.getByRole('link', { name: /^Cart/ }));
  await screen.findByRole('heading', { level: 1, name: 'Cart' });
}

describe('at most 10 of a product', () => {
  it('stops the product page at 10', async () => {
    const { user } = app('/products/skillet');
    await screen.findByRole('heading', { level: 1, name: 'Cast Iron Skillet' });

    const quantity = screen.getByRole('spinbutton', { name: 'Quantity' });
    await user.clear(quantity);
    await user.type(quantity, '25');
    expect(quantity).toHaveValue(10);
    expect(screen.getByRole('button', { name: 'Increase quantity' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Add to cart' }));
    expect(screen.getByRole('link', { name: 'Cart, 10 items' })).toBeInTheDocument();
  });

  it('does not go past 10 when the product is added again from the list', async () => {
    const { user } = app('/products/skillet');
    await screen.findByRole('heading', { level: 1, name: 'Cast Iron Skillet' });
    for (let i = 1; i < 8; i++) await user.click(screen.getByRole('button', { name: 'Increase quantity' }));
    expect(screen.getByRole('spinbutton', { name: 'Quantity' })).toHaveValue(8);
    await user.click(screen.getByRole('button', { name: 'Add to cart' }));
    expect(screen.getByRole('link', { name: 'Cart, 8 items' })).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: '← Back to products' }));
    const add = await screen.findByRole('button', { name: 'Add Cast Iron Skillet to cart' });
    await user.click(add);
    await user.click(add);
    await user.click(add);
    await user.click(screen.getByRole('button', { name: 'Add Camp Mug to cart' }));

    await openCart(user);
    expect(cartQuantity('Cast Iron Skillet')).toHaveValue(10);
    expect(cartQuantity('Camp Mug')).toHaveValue(1);
    const summary = screen.getByRole('region', { name: 'Order summary' });
    expect(within(summary).getByRole('row', { name: /^Subtotal/ })).toHaveTextContent('$508.00');
  });

  it('stops the cart at 10', async () => {
    const { user } = app('/products/skillet');
    await screen.findByRole('heading', { level: 1, name: 'Cast Iron Skillet' });
    await user.click(screen.getByRole('button', { name: 'Add to cart' }));
    await openCart(user);

    const quantity = cartQuantity('Cast Iron Skillet');
    await user.clear(quantity);
    await user.type(quantity, '15');

    expect(quantity).toHaveValue(10);
    expect(screen.getByRole('button', { name: 'Increase quantity for cast iron skillet' })).toBeDisabled();
  });

  it('still stops at the stock when there are fewer than 10', async () => {
    const { user } = app('/products/lamp');
    await screen.findByRole('heading', { level: 1, name: 'Desk Lamp' });

    const quantity = screen.getByRole('spinbutton', { name: 'Quantity' });
    await user.clear(quantity);
    await user.type(quantity, '9');
    expect(quantity).toHaveValue(4);
  });

  it('brings a cart saved on the device with more than 10 down to 10, and orders 10', async () => {
    window.localStorage.setItem(
      'shop-web:cart:v2',
      JSON.stringify({
        lines: [
          { productId: 'skillet', name: 'Cast Iron Skillet', price: 4900, quantity: 12, stock: 50 },
          { productId: 'mug', name: 'Camp Mug', price: 1800, quantity: 2, stock: 30 },
        ],
      }),
    );
    const { user, api } = app('/cart');

    expect(cartQuantity('Cast Iron Skillet')).toHaveValue(10);
    expect(cartQuantity('Camp Mug')).toHaveValue(2);
    expect(screen.getByRole('link', { name: 'Cart, 12 items' })).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: 'Go to checkout' }));
    await screen.findByRole('heading', { name: 'Checkout' });
    await user.type(screen.getByLabelText('Full name'), 'Ada Lovelace');
    await user.type(screen.getByLabelText('Email'), 'ada@example.com');
    await user.type(screen.getByLabelText('Address'), '12 Analytical Row');
    await user.type(screen.getByLabelText('City'), 'Springfield');
    await user.type(screen.getByLabelText('Postal code'), '62704');
    await user.click(screen.getByRole('button', { name: 'Place order' }));

    await screen.findByRole('heading', { name: 'Thank you for your order' });
    expect(api.orders.at(-1)!.lines.find((l) => l.productId === 'skillet')?.quantity).toBe(10);
  });

  it('keeps a saved item’s move to the cart within 10', async () => {
    const { user } = app('/products/skillet');
    await screen.findByRole('heading', { level: 1, name: 'Cast Iron Skillet' });
    const quantity = screen.getByRole('spinbutton', { name: 'Quantity' });
    await user.clear(quantity);
    await user.type(quantity, '10');
    await user.click(screen.getByRole('button', { name: 'Add to cart' }));
    await user.click(screen.getByRole('button', { name: 'Save for later' }));

    await user.click(screen.getByRole('link', { name: /^Saved/ }));
    await user.click(await screen.findByRole('button', { name: 'Move Cast Iron Skillet to cart' }));

    await openCart(user);
    expect(cartQuantity('Cast Iron Skillet')).toHaveValue(10);
  });

  it('says how many really went in when an older, bigger order is bought again', async () => {
    window.localStorage.setItem('shop-web:orders:v1', JSON.stringify(['ord_big']));
    const { user, events } = app('/orders');

    await user.click(await screen.findByRole('button', { name: 'Buy order 100512 again' }));
    await screen.findByRole('heading', { level: 1, name: 'Cart' });

    expect(await screen.findByText('Added 12 items to your cart')).toBeInTheDocument();
    expect(cartQuantity('Cast Iron Skillet')).toHaveValue(10);
    expect(cartQuantity('Camp Mug')).toHaveValue(2);
    const adds = events.filter((e) => e.name === 'add_to_cart');
    expect(adds).toHaveLength(2);
    expect(adds[0]).toMatchObject({ productId: 'skillet', quantity: 10, source: 'reorder' });
    expect(adds[1]).toMatchObject({ productId: 'mug', quantity: 2, source: 'reorder' });
  });

  it('tops up to 10 when the cart already holds some', async () => {
    window.localStorage.setItem('shop-web:orders:v1', JSON.stringify(['ord_big']));
    window.localStorage.setItem(
      'shop-web:cart:v2',
      JSON.stringify({ lines: [{ productId: 'skillet', name: 'Cast Iron Skillet', price: 4900, quantity: 7, stock: 50 }] }),
    );
    const { user } = app('/orders');

    await user.click(await screen.findByRole('button', { name: 'Buy order 100512 again' }));
    await screen.findByRole('heading', { level: 1, name: 'Cart' });

    expect(await screen.findByText('Added 5 items to your cart')).toBeInTheDocument();
    expect(cartQuantity('Cast Iron Skillet')).toHaveValue(10);
  });
});
