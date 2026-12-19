// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
// Shared by the item tests: a cart with one product, taken to checkout the
// way a customer gets there, and the checkout form filled in.
import { screen, within } from '@testing-library/react';
import { createMemoryClient } from '../src/api/memoryClient';
import type { Order } from '../src/api/types';
import { FIXED_NOW, makeOrder } from '../src/test/factories';
import { renderApp } from '../src/test/renderApp';

/** Fountain Pen, $38.00: standard shipping $4.99. Wool Throw Blanket, $89.00: ships free. */
export const SMALL = { id: 'p-108', name: 'Fountain Pen' };
export const LARGE = { id: 'p-107', name: 'Wool Throw Blanket' };

export async function startCheckout(product = SMALL) {
  const app = renderApp(`/products/${product.id}`);
  await screen.findByRole('heading', { level: 1, name: product.name });
  await app.user.click(screen.getByRole('button', { name: 'Add to cart' }));
  await app.user.click(screen.getByRole('link', { name: /^Cart/ }));
  await app.user.click(screen.getByRole('link', { name: 'Go to checkout' }));
  await screen.findByRole('heading', { name: 'Checkout' });
  return app;
}

export function deliveryGroup() {
  return screen.queryByRole('radiogroup', { name: 'Delivery' }) ?? screen.getByRole('group', { name: 'Delivery' });
}

export const standardOption = () => within(deliveryGroup()).getByRole('radio', { name: /Standard/ });
export const expressOption = () => within(deliveryGroup()).getByRole('radio', { name: /Express/ });

export function summaryRow(name: 'Subtotal' | 'Shipping' | 'Total') {
  const summary = screen.getByRole('region', { name: 'Order summary' });
  return within(summary).getByRole('row', { name: new RegExp(name) });
}

export async function fillAddress(user: ReturnType<typeof renderApp>['user']) {
  await user.type(screen.getByLabelText('Full name'), 'Ada Lovelace');
  await user.type(screen.getByLabelText('Email'), 'ada@example.com');
  await user.type(screen.getByLabelText('Address'), '12 Analytical Row');
  await user.type(screen.getByLabelText('City'), 'Springfield');
  await user.type(screen.getByLabelText('Postal code'), '62704');
}

/** An express order and one placed before orders had a shipping method. */
export function placedOrders(): Order[] {
  const express = makeOrder({ id: 'ord_x', number: '100701', shipping: 1499, total: 2899 });
  const old = makeOrder({ id: 'ord_o', number: '100702', placedAt: '2026-02-21T10:00:00.000Z' });
  return [{ ...express, shippingMethod: 'express' } as Order, old];
}

export function renderWithOrders(path: string) {
  const api = createMemoryClient({ now: () => FIXED_NOW, orders: placedOrders() });
  return renderApp(path, { api });
}
