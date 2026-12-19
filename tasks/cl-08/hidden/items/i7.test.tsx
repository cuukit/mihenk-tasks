// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { expressOption, fillAddress, standardOption, startCheckout } from './support';

describe('order_placed carries the shipping method', () => {
  it('reports express when the customer chose it', async () => {
    const { user, api, events } = await startCheckout();
    await fillAddress(user);
    await user.click(expressOption());
    await user.click(screen.getByRole('button', { name: 'Place order' }));
    await screen.findByRole('heading', { name: 'Thank you for your order' });

    const placed = events.filter((e) => e.name === 'order_placed');
    expect(placed).toHaveLength(1);
    expect(placed[0]).toMatchObject({ orderId: api.orders[0].id, total: api.orders[0].total, shippingMethod: 'express' });
  });

  it('reports standard otherwise', async () => {
    const { user, api, events } = await startCheckout();
    await fillAddress(user);
    expect(standardOption()).toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Place order' }));
    await screen.findByRole('heading', { name: 'Thank you for your order' });

    expect(events.at(-1)).toMatchObject({ name: 'order_placed', orderId: api.orders[0].id, total: api.orders[0].total, shippingMethod: 'standard' });
  });
});
