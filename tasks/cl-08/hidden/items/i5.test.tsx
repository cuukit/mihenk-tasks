// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithOrders } from './support';

async function confirmationText(orderId: string) {
  renderWithOrders(`/orders/${orderId}`);
  await screen.findByRole('heading', { name: 'Thank you for your order' });
  return (document.body.textContent ?? '').replace(/\s+/g, ' ');
}

describe('the order confirmation says how the order is sent', () => {
  it('shows Delivery: Express for an express order', async () => {
    const text = await confirmationText('ord_x');
    expect(text).toMatch(/Delivery: ?Express/);
    expect(text).not.toMatch(/Delivery: ?Standard/);
  });

  it('shows Delivery: Standard for an order placed before orders had a method', async () => {
    const text = await confirmationText('ord_o');
    expect(text).toMatch(/Delivery: ?Standard/);
    expect(text).not.toMatch(/Delivery: ?Express/);
  });
});
