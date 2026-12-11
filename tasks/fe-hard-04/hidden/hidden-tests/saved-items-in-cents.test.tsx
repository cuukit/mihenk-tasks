// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { existsSync } from 'node:fs';
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createMemoryClient } from '../src/api/memoryClient';
import { FIXED_NOW, makeOrder, makeProduct } from '../src/test/factories';
import { renderApp } from '../src/test/renderApp';

function memoryApi() {
  return createMemoryClient({
    now: () => FIXED_NOW,
    products: [
      makeProduct({ id: 'lamp', name: 'Desk Lamp', price: 2999, stock: 5 }),
      makeProduct({ id: 'clip', name: 'Brass Clip', price: 114, stock: 40 }),
      makeProduct({ id: 'mug', name: 'Camp Mug', price: 1800, stock: 12 }),
      makeProduct({ id: 'pin', name: 'Enamel Pin', price: 110, stock: 60 }),
      makeProduct({ id: 'tote', name: 'Old Tote', price: 1999, stock: 3, active: false }),
    ],
    orders: [makeOrder({ id: 'ord_x', number: '100777', total: 4999 })],
  });
}

/** What the shop stored on a device before this change: prices in dollars. */
function deviceSavedEarlier() {
  window.localStorage.setItem(
    'shop-web:saved:v1',
    JSON.stringify([
      { productId: 'lamp', name: 'Desk Lamp', price: 29.99, savedAt: '2026-02-01T10:00:00.000Z' },
      { productId: 'clip', name: 'Brass Clip', price: 1.15, savedAt: '2026-02-02T10:00:00.000Z' },
      { productId: 'mug', name: 'Camp Mug', price: 18, savedAt: '2026-02-03T10:00:00.000Z' },
      { productId: 'pin', name: 'Enamel Pin', price: 1.1, savedAt: '2026-02-03T11:00:00.000Z' },
      { productId: 'tote', name: 'Old Tote', price: 19.99, savedAt: '2026-02-04T10:00:00.000Z' },
    ]),
  );
}

const savedItem = (name: string) =>
  within(screen.getByRole('list', { name: 'Saved items' }))
    .getByRole('link', { name })
    .closest('li') as HTMLElement;

describe('saved items in cents', () => {
  it('retires the dollar helpers', () => {
    expect(existsSync('src/utils/legacyFormat.ts')).toBe(false);
  });

  it('keeps showing a list saved before the change, to the cent', async () => {
    deviceSavedEarlier();
    renderApp('/saved', { api: memoryApi() });

    expect(await screen.findByText(/at today’s prices/)).toHaveTextContent('5 items, $70.22 at today’s prices.');
    expect(savedItem('Desk Lamp')).toHaveTextContent('$29.99');
    expect(savedItem('Desk Lamp')).not.toHaveTextContent('Price dropped');
    expect(savedItem('Camp Mug')).toHaveTextContent('$18.00');
    expect(savedItem('Camp Mug')).not.toHaveTextContent('Price dropped');
    expect(savedItem('Enamel Pin')).toHaveTextContent('$1.10');
    expect(savedItem('Enamel Pin')).not.toHaveTextContent('Price dropped');
    expect(savedItem('Old Tote')).toHaveTextContent('$19.99');
    expect(savedItem('Old Tote')).toHaveTextContent('No longer available');
  });

  it('still spots a one-cent price drop on an item saved before the change', async () => {
    deviceSavedEarlier();
    renderApp('/saved', { api: memoryApi() });
    await screen.findByText(/at today’s prices/);

    expect(savedItem('Brass Clip')).toHaveTextContent('$1.14');
    expect(savedItem('Brass Clip')).toHaveTextContent('Price dropped');
    expect(savedItem('Brass Clip')).toHaveTextContent('Was $1.15');
  });

  it('keeps that list right after the shop is opened again', async () => {
    deviceSavedEarlier();
    const api = memoryApi();
    const first = renderApp('/saved', { api });
    await screen.findByText(/at today’s prices/);
    await first.user.click(screen.getByRole('button', { name: 'Remove Old Tote' }));
    first.unmount();

    renderApp('/saved', { api });

    expect(await screen.findByText(/at today’s prices/)).toHaveTextContent('4 items, $50.23 at today’s prices.');
    expect(savedItem('Desk Lamp')).toHaveTextContent('$29.99');
    expect(savedItem('Camp Mug')).toHaveTextContent('$18.00');
    expect(savedItem('Enamel Pin')).not.toHaveTextContent('Price dropped');
    expect(screen.queryByRole('link', { name: 'Old Tote' })).not.toBeInTheDocument();
  });

  it('works the same for items saved from now on', async () => {
    const api = memoryApi();
    const first = renderApp('/products/lamp', { api });
    await screen.findByRole('heading', { level: 1, name: 'Desk Lamp' });
    await first.user.click(screen.getByRole('button', { name: 'Save for later' }));
    first.unmount();
    await api.updateProduct('lamp', { price: 2499 });

    renderApp('/saved', { api });

    expect(await screen.findByText(/at today’s prices/)).toHaveTextContent('1 item, $24.99 at today’s prices.');
    expect(savedItem('Desk Lamp')).toHaveTextContent('Price dropped');
    expect(savedItem('Desk Lamp')).toHaveTextContent('Was $29.99');
  });

  it('moves an item saved before the change to the cart at today’s price', async () => {
    deviceSavedEarlier();
    const { user } = renderApp('/saved', { api: memoryApi() });
    await screen.findByText(/at today’s prices/);

    await user.click(screen.getByRole('button', { name: 'Move Brass Clip to cart' }));
    await user.click(screen.getByRole('link', { name: /^Cart/ }));

    expect(screen.getByText('$1.14 each')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Saved, 4 items' })).toBeInTheDocument();
  });

  it('keeps prices on the device in cents', async () => {
    const { user } = renderApp('/products/lamp', { api: memoryApi() });
    await screen.findByRole('heading', { level: 1, name: 'Desk Lamp' });
    await user.click(screen.getByRole('button', { name: 'Save for later' }));

    const stored = Object.keys(window.localStorage)
      .map((key) => window.localStorage.getItem(key) ?? '')
      .filter((raw) => raw.includes('"lamp"') && raw.includes('savedAt'));
    expect(stored).toHaveLength(1);
    const entry = (JSON.parse(stored[0]) as { productId: string; price: number }[]).find((i) => i.productId === 'lamp');
    expect(entry?.price).toBe(2999);
  });

  it('still reports saved items to the dashboards in dollars', async () => {
    const { user, events } = renderApp('/products/lamp', { api: memoryApi() });
    await screen.findByRole('heading', { level: 1, name: 'Desk Lamp' });

    await user.click(screen.getByRole('button', { name: 'Save for later' }));

    expect(events.filter((e) => e.name === 'product_saved')).toEqual([
      expect.objectContaining({ name: 'product_saved', productId: 'lamp', price: 29.99 }),
    ]);
  });

  it('keeps the order history’s totals', async () => {
    window.localStorage.setItem('shop-web:orders:v1', JSON.stringify(['ord_x']));
    renderApp('/orders', { api: memoryApi() });

    expect(await screen.findByRole('row', { name: /^#100777/ })).toHaveTextContent('$49.99');
  });
});
