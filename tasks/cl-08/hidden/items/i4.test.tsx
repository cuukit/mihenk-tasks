// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createMemoryClient } from '../src/api/memoryClient';
import { ApiError, type CreateOrderInput } from '../src/api/types';
import { FIXED_NOW, makeOrder } from '../src/test/factories';
import { expressOption, fillAddress, startCheckout } from './support';

const customer = makeOrder().customer;

describe('orders are placed with the chosen delivery', () => {
  it('places an express order and confirms what the summary showed', async () => {
    const { user, api } = await startCheckout();
    await fillAddress(user);
    await user.click(expressOption());
    await user.click(screen.getByRole('button', { name: 'Place order' }));

    expect(await screen.findByRole('heading', { name: 'Thank you for your order' })).toBeInTheDocument();
    expect(screen.getByText(/Total paid/)).toHaveTextContent('$52.99');
    expect(api.orders[0]).toMatchObject({ shippingMethod: 'express', subtotal: 3800, shipping: 1499, total: 5299 });
  });

  it('the in-memory API charges, stores and checks the shipping method like shop-api', async () => {
    const api = createMemoryClient({ now: () => FIXED_NOW });
    const line = { productId: 'p-107', quantity: 1 };

    const standard = await api.createOrder({ customer, lines: [line] });
    expect(standard).toMatchObject({ shippingMethod: 'standard', shipping: 0, total: 8900 });

    const express = await api.createOrder({ customer, lines: [line], shippingMethod: 'express' } as CreateOrderInput);
    expect(express).toMatchObject({ shippingMethod: 'express', shipping: 1499, total: 10399 });
    expect((await api.getOrder(express.id)).shippingMethod).toBe('express');

    const abroad = { customer: { ...customer, country: 'DE', postalCode: '10115' }, lines: [line], shippingMethod: 'express' } as CreateOrderInput;
    const refused = await api.createOrder(abroad).then(
      () => null,
      (error: unknown) => error,
    );
    expect(refused).toBeInstanceOf(ApiError);
    expect((refused as ApiError).status).toBe(422);
    expect(api.orders).toHaveLength(2);
  });
});
