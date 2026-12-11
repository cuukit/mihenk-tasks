// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '../src/test/renderApp';

type User = ReturnType<typeof renderApp>['user'];

const card = (name: string) => screen.getByRole('article', { name });

async function openAdmin(user: User) {
  await user.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'Admin' }));
  await screen.findByRole('table', { name: 'All products' });
}

async function openShop(user: User, count = '12 products') {
  await user.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'Products' }));
  await screen.findByText(count);
}

async function editInAdmin(user: User, name: string, field: 'Name' | 'Price' | 'Stock', value: string) {
  await user.click(screen.getByRole('button', { name: `Edit ${name}` }));
  const input = screen.getByRole('textbox', { name: field });
  await user.clear(input);
  await user.type(input, value);
  await user.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument());
}

describe('changes made in admin reach the shop', () => {
  it('shows a new price in the list and charges it in the cart', async () => {
    const { user } = renderApp('/products');
    await screen.findByText('12 products');
    expect(card('Chef Knife')).toHaveTextContent('$75.00');

    await openAdmin(user);
    await editInAdmin(user, 'Chef Knife', 'Price', '59');
    await openShop(user);

    expect(card('Chef Knife')).toHaveTextContent('$59.00');
    expect(card('Chef Knife')).not.toHaveTextContent('$75.00');

    await user.click(screen.getByRole('button', { name: 'Add Chef Knife to cart' }));
    await user.click(screen.getByRole('link', { name: /^Cart/ }));
    expect(screen.getByText('$59.00 each')).toBeInTheDocument();
    const summary = screen.getByRole('region', { name: 'Order summary' });
    expect(within(summary).getByRole('row', { name: /^Subtotal/ })).toHaveTextContent('$59.00');
  });

  it('shows the new price on a product page that was open before', async () => {
    const { user } = renderApp('/products/p-110');
    await screen.findByRole('heading', { level: 1, name: 'Chef Knife' });

    await openAdmin(user);
    await editInAdmin(user, 'Chef Knife', 'Price', '59');
    await openShop(user);
    await user.click(screen.getByRole('link', { name: 'Chef Knife' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Chef Knife' })).toBeInTheDocument();
    expect(screen.getByText('$59.00')).toBeInTheDocument();
  });

  it('takes a hidden product out of the shop and brings it back when shown', async () => {
    const { user } = renderApp('/products');
    await screen.findByText('12 products');

    await openAdmin(user);
    await user.click(screen.getByRole('button', { name: 'Hide Brass Desk Lamp' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Hide product' }));
    await screen.findByText('Brass Desk Lamp is hidden');
    await openShop(user, '11 products');

    expect(screen.queryByRole('article', { name: 'Brass Desk Lamp' })).not.toBeInTheDocument();

    await openAdmin(user);
    await user.click(screen.getByRole('button', { name: 'Show Old Logo Tote' }));
    await screen.findByText('Old Logo Tote is visible again');
    await openShop(user, '12 products');

    expect(card('Old Logo Tote')).toHaveTextContent('$9.00');
  });

  it('shows a renamed product and its new stock in the list and in search', async () => {
    const { user } = renderApp('/products');
    await screen.findByText('12 products');

    await openAdmin(user);
    await editInAdmin(user, 'Fountain Pen', 'Name', 'Fountain Pen Steel');
    await editInAdmin(user, 'Fountain Pen Steel', 'Stock', '3');
    await openShop(user);

    expect(card('Fountain Pen Steel')).toHaveTextContent('Only 3 left');
    await user.type(screen.getByLabelText('Search products'), 'steel');
    expect(await screen.findByText('1 product')).toBeInTheDocument();
  });

  it('shows the new price, and the drop, in the saved list', async () => {
    const { user } = renderApp('/products/p-110');
    await screen.findByRole('heading', { level: 1, name: 'Chef Knife' });
    await user.click(screen.getByRole('button', { name: 'Save for later' }));

    await openAdmin(user);
    await editInAdmin(user, 'Chef Knife', 'Price', '59');
    await user.click(screen.getByRole('link', { name: /^Saved/ }));

    const saved = await screen.findByRole('list', { name: 'Saved items' });
    expect(saved).toHaveTextContent('$59.00');
    expect(saved).toHaveTextContent('Price dropped');
    expect(saved).toHaveTextContent('Was $75.00');
    expect(screen.getByText(/at today’s prices/)).toHaveTextContent('1 item, $59.00 at today’s prices.');
  });

  it('shows the new price under "Recently viewed"', async () => {
    const { user } = renderApp('/products/p-110');
    await screen.findByRole('heading', { level: 1, name: 'Chef Knife' });

    await openAdmin(user);
    await editInAdmin(user, 'Chef Knife', 'Price', '59');
    await openShop(user);
    await user.click(screen.getByRole('link', { name: 'Fountain Pen' }));
    await screen.findByRole('heading', { level: 1, name: 'Fountain Pen' });

    const recent = await screen.findByRole('region', { name: 'Recently viewed' });
    expect(within(recent).getByRole('listitem')).toHaveTextContent('Chef Knife $59.00');
  });

  it('shows the stock from an imported count in the list and on the product page', async () => {
    const { user } = renderApp('/products/p-110');
    await screen.findByRole('heading', { level: 1, name: 'Chef Knife' });
    await openShop(user);
    expect(card('Chef Knife')).not.toHaveTextContent('Only 2 left');

    await openAdmin(user);
    await user.click(screen.getByRole('button', { name: 'Import stock count' }));
    await user.type(screen.getByLabelText('Stock count'), 'p-110, 2{Enter}p-104, 0');
    await user.click(screen.getByRole('button', { name: 'Import' }));
    await screen.findByText('Stock updated for 2 products');
    await openShop(user);

    expect(card('Chef Knife')).toHaveTextContent('Only 2 left');
    await user.click(screen.getByRole('link', { name: 'Chef Knife' }));
    expect(await screen.findByText('In stock (2 left)')).toBeInTheDocument();
    expect(screen.getByRole('spinbutton', { name: 'Quantity' })).toHaveAttribute('max', '2');
  });
});
