import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createMemoryClient } from '../../api/memoryClient';
import { FIXED_NOW, makeOrder, makeProduct } from '../../test/factories';
import { renderApp } from '../../test/renderApp';
import { RECENT_ORDERS_KEY } from './recentOrders';

function setup() {
  const api = createMemoryClient({
    now: () => FIXED_NOW,
    products: [
      makeProduct({ id: 'mug', name: 'Camp Mug', price: 1800, stock: 4 }),
      makeProduct({ id: 'tote', name: 'Old Tote', price: 900, stock: 3, active: false }),
    ],
    orders: [
      makeOrder({
        id: 'ord_a',
        number: '100301',
        placedAt: '2026-02-20T10:00:00.000Z',
        lines: [
          { productId: 'mug', name: 'Camp Mug', quantity: 2, unitPrice: 1800 },
          { productId: 'tote', name: 'Old Tote', quantity: 1, unitPrice: 900 },
        ],
        subtotal: 4500,
        shipping: 499,
        total: 4999,
        status: 'shipped',
      }),
      makeOrder({ id: 'ord_b', number: '100302', placedAt: '2026-03-01T08:00:00.000Z', status: 'cancelled' }),
      makeOrder({ id: 'ord_other', number: '100303' }),
    ],
  });
  window.localStorage.setItem(RECENT_ORDERS_KEY, JSON.stringify(['ord_b', 'ord_a', 'ord_gone']));
  return renderApp('/orders', { api });
}

const row = (number: string) => screen.getByRole('row', { name: new RegExp(`^#${number}`) });

describe('OrderHistoryPage', () => {
  it('says so when nothing was ordered on this device', () => {
    renderApp('/orders');
    expect(screen.getByRole('heading', { name: 'No orders yet' })).toBeInTheDocument();
  });

  it('lists the orders placed on this device', async () => {
    setup();
    const table = await screen.findByRole('table', { name: 'Orders placed on this device' });

    expect(within(table).getAllByRole('row')).toHaveLength(3);
    expect(row('100301')).toHaveTextContent('Feb 20, 2026');
    expect(row('100301')).toHaveTextContent('$49.99');
    expect(row('100301')).toHaveTextContent('Shipped');
    expect(within(row('100301')).getAllByRole('cell')[2]).toHaveTextContent('3');
    expect(screen.queryByText('#100303')).not.toBeInTheDocument();
  });

  it('shows until when an order can be returned', async () => {
    setup();
    await screen.findByRole('table', { name: 'Orders placed on this device' });

    expect(row('100301')).toHaveTextContent('Mar 22, 2026');
    expect(within(row('100301')).getByRole('link', { name: 'Return items from order #100301' })).toHaveAttribute(
      'href',
      '/returns',
    );
    expect(within(row('100302')).getAllByRole('cell')[5]).toHaveTextContent('—');
    expect(within(row('100302')).queryByRole('link', { name: /^Return items/ })).not.toBeInTheDocument();
  });

  it('buys an order again, leaving out what is no longer sold', async () => {
    const { user, events } = setup();
    await screen.findByRole('table', { name: 'Orders placed on this device' });

    await user.click(screen.getByRole('button', { name: 'Buy order 100301 again' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Cart' })).toBeInTheDocument();
    expect(
      screen.getByText('Added 2 items to your cart. 1 product from this order can’t be bought any more.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('spinbutton', { name: 'Quantity for Camp Mug' })).toHaveValue(2);
    expect(events.at(-1)).toMatchObject({ name: 'add_to_cart', productId: 'mug', quantity: 2, source: 'reorder' });
  });

  it('adds only what stock allows on top of the cart', async () => {
    window.localStorage.setItem(
      'shop-web:cart:v2',
      JSON.stringify({ lines: [{ productId: 'mug', name: 'Camp Mug', price: 1800, quantity: 3, stock: 4 }] }),
    );
    const { user, events } = setup();
    await screen.findByRole('table', { name: 'Orders placed on this device' });

    await user.click(screen.getByRole('button', { name: 'Buy order 100301 again' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Cart' })).toBeInTheDocument();
    expect(
      await screen.findByText('Added 1 item to your cart. 1 product from this order can’t be bought any more.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('spinbutton', { name: 'Quantity for Camp Mug' })).toHaveValue(4);
    expect(events.at(-1)).toMatchObject({ name: 'add_to_cart', productId: 'mug', quantity: 1 });
  });
});
