import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createMemoryClient } from '../../api/memoryClient';
import { FIXED_NOW, makeProduct } from '../../test/factories';
import { renderApp } from '../../test/renderApp';

function setup() {
  const api = createMemoryClient({
    now: () => FIXED_NOW,
    products: [
      makeProduct({ id: 'a', name: 'Apron', price: 2500, stock: 4, updatedAt: '2026-01-10T08:00:00.000Z' }),
      makeProduct({ id: 'b', name: 'Bread Knife', price: 3900, stock: 0, active: false }),
    ],
  });
  return renderApp('/admin/products', { api });
}

const rowFor = (name: string) => screen.getByRole('row', { name: new RegExp(`^${name}`) });

describe('AdminProductsPage', () => {
  it('lists every product, hidden ones included', async () => {
    setup();
    const table = await screen.findByRole('table', { name: 'All products' });

    expect(within(table).getAllByRole('row')).toHaveLength(3);
    expect(rowFor('Apron')).toHaveTextContent('$25.00');
    expect(rowFor('Apron')).toHaveTextContent('Jan 10, 2026');
    expect(rowFor('Bread Knife')).toHaveTextContent('Hidden');
  });

  it('edits a product inline', async () => {
    const { user, api } = setup();
    await screen.findByRole('table', { name: 'All products' });

    await user.click(screen.getByRole('button', { name: 'Edit Apron' }));
    const price = screen.getByRole('textbox', { name: 'Price' });
    await user.clear(price);
    await user.type(price, '27.5');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByText('Saved Apron')).toBeInTheDocument();
    expect(rowFor('Apron')).toHaveTextContent('$27.50');
    expect(rowFor('Apron')).toHaveTextContent('Mar 5, 2026');
    expect((await api.getProduct('a')).price).toBe(2750);
  });

  it('keeps the row in edit mode when the price is not a number', async () => {
    const { user } = setup();
    await screen.findByRole('table', { name: 'All products' });

    await user.click(screen.getByRole('button', { name: 'Edit Apron' }));
    const price = screen.getByRole('textbox', { name: 'Price' });
    await user.clear(price);
    await user.type(price, 'cheap');
    await user.keyboard('{Enter}');

    expect(screen.getByText('Enter a price like 12.99')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Price' })).toBeInTheDocument();
  });

  it('cancels with Escape', async () => {
    const { user } = setup();
    await screen.findByRole('table', { name: 'All products' });

    await user.click(screen.getByRole('button', { name: 'Edit Apron' }));
    await user.type(screen.getByRole('textbox', { name: 'Name' }), ' XL');
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('textbox', { name: 'Name' })).not.toBeInTheDocument();
    expect(rowFor('Apron')).not.toHaveTextContent('XL');
  });

  it('asks before hiding a product', async () => {
    const { user } = setup();
    await screen.findByRole('table', { name: 'All products' });

    await user.click(screen.getByRole('button', { name: 'Hide Apron' }));
    const dialog = screen.getByRole('dialog', { name: 'Hide Apron?' });
    await user.click(within(dialog).getByRole('button', { name: 'Hide product' }));

    expect(await screen.findByText('Apron is hidden')).toBeInTheDocument();
    expect(rowFor('Apron')).toHaveTextContent('Hidden');
  });

  it('shows a hidden product again', async () => {
    const { user, api } = setup();
    await screen.findByRole('table', { name: 'All products' });

    await user.click(screen.getByRole('button', { name: 'Show Bread Knife' }));

    expect(await screen.findByText('Bread Knife is visible again')).toBeInTheDocument();
    expect(rowFor('Bread Knife')).toHaveTextContent('Active');
    expect((await api.getProduct('b')).active).toBe(true);
  });

  it('narrows the table to what is running low', async () => {
    const { user } = setup();
    await screen.findByRole('table', { name: 'All products' });

    await user.click(screen.getByLabelText('Low stock only'));

    expect(rowFor('Apron')).toBeInTheDocument();
    expect(rowFor('Bread Knife')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Edit Apron' }));
    const stock = screen.getByRole('textbox', { name: 'Stock' });
    await user.clear(stock);
    await user.type(stock, '40{Enter}');

    expect(await screen.findByText('Saved Apron')).toBeInTheDocument();
    expect(screen.queryByRole('row', { name: /^Apron/ })).not.toBeInTheDocument();
  });

  it('imports the warehouse stock count', async () => {
    const { user, api } = setup();
    await screen.findByRole('table', { name: 'All products' });

    await user.click(screen.getByRole('button', { name: 'Import stock count' }));
    await user.type(screen.getByLabelText('Stock count'), 'a, 40{Enter}b, 2');
    await user.click(screen.getByRole('button', { name: 'Import' }));

    expect(await screen.findByText('Stock updated for 2 products')).toBeInTheDocument();
    expect(rowFor('Apron')).toHaveTextContent('40');
    expect((await api.getProduct('b')).stock).toBe(2);
  });
});
