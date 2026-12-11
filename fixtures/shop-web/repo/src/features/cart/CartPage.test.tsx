import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '../../test/renderApp';

async function addFromDetail(user: ReturnType<typeof renderApp>['user'], name: string) {
  await screen.findByRole('heading', { level: 1, name });
  await user.click(screen.getByRole('button', { name: 'Add to cart' }));
}

describe('CartPage', () => {
  it('is empty at first', () => {
    renderApp('/cart');
    expect(screen.getByRole('heading', { name: 'Your cart is empty' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Browse products' })).toBeInTheDocument();
  });

  it('shows lines, totals and the free-shipping hint', async () => {
    const { user } = renderApp('/products/p-101');
    await addFromDetail(user, 'Linen Tea Towel');
    await user.click(screen.getByRole('link', { name: /^Cart/ }));

    const summary = screen.getByRole('region', { name: 'Order summary' });
    expect(within(summary).getByRole('row', { name: /Subtotal/ })).toHaveTextContent('$12.50');
    expect(within(summary).getByRole('row', { name: /Shipping/ })).toHaveTextContent('$4.99');
    expect(within(summary).getByRole('row', { name: /Total/ })).toHaveTextContent('$17.49');
    expect(screen.getByText('Add $37.50 more to get free shipping.')).toBeInTheDocument();
  });

  it('updates totals when the quantity changes and ships large orders free', async () => {
    const { user } = renderApp('/products/p-110');
    await addFromDetail(user, 'Chef Knife');
    await user.click(screen.getByRole('link', { name: /^Cart/ }));

    await user.click(screen.getByRole('button', { name: 'Increase quantity for chef knife' }));

    const summary = screen.getByRole('region', { name: 'Order summary' });
    expect(within(summary).getByRole('row', { name: /Subtotal/ })).toHaveTextContent('$150.00');
    expect(within(summary).getByRole('row', { name: /Shipping/ })).toHaveTextContent('Free');
    expect(screen.queryByText(/more to get free shipping/)).not.toBeInTheDocument();
  });

  it('removes a line', async () => {
    const { user } = renderApp('/products/p-101');
    await addFromDetail(user, 'Linen Tea Towel');
    await user.click(screen.getByRole('link', { name: /^Cart/ }));

    await user.click(screen.getByRole('button', { name: 'Remove Linen Tea Towel' }));

    expect(screen.getByRole('heading', { name: 'Your cart is empty' })).toBeInTheDocument();
  });

  it('asks before emptying the cart', async () => {
    const { user } = renderApp('/products/p-101');
    await addFromDetail(user, 'Linen Tea Towel');
    await user.click(screen.getByRole('link', { name: /^Cart/ }));

    await user.click(screen.getByRole('button', { name: 'Empty cart' }));
    const dialog = screen.getByRole('dialog', { name: 'Empty your cart?' });
    await user.click(within(dialog).getByRole('button', { name: 'Keep items' }));

    expect(screen.getByRole('list', { name: 'Cart items' })).toBeInTheDocument();
  });

  it('never goes above what is in stock', async () => {
    const { user } = renderApp('/products/p-103');
    await addFromDetail(user, 'Brass Desk Lamp');
    await user.click(screen.getByRole('link', { name: /^Cart/ }));

    const quantity = screen.getByRole('spinbutton', { name: 'Quantity for Brass Desk Lamp' });
    await user.clear(quantity);
    await user.type(quantity, '9');

    expect(quantity).toHaveValue(5);
    expect(screen.getByRole('button', { name: 'Increase quantity for brass desk lamp' })).toBeDisabled();
    expect(screen.getByText('Only 5 left')).toBeInTheDocument();
  });
});
