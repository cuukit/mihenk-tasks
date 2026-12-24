import { screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { createMemoryClient } from '../../api/memoryClient';
import { FIXED_NOW } from '../../test/factories';
import { renderApp } from '../../test/renderApp';

const productNames = () =>
  within(screen.getByRole('list', { name: 'Products' }))
    .getAllByRole('heading', { level: 3 })
    .map((heading) => heading.textContent);

describe('ProductListPage', () => {
  it('lists active products in featured order', async () => {
    renderApp('/products');

    expect(await screen.findByText('14 products')).toBeInTheDocument();
    expect(productNames().slice(0, 3)).toEqual(['Cast Iron Skillet', 'Dot Grid Notebook', 'Enamel Camp Mug']);
    expect(screen.queryByText('Old Logo Tote')).not.toBeInTheDocument();
  });

  it('searches by name', async () => {
    const { user } = renderApp('/products');
    await screen.findByText('14 products');

    await user.type(screen.getByLabelText('Search products'), 'camp');

    expect(await screen.findByText('2 products')).toBeInTheDocument();
    expect(productNames()).toEqual(['Enamel Camp Mug', 'Folding Camp Stool']);
  });

  it('filters by category and sorts by price', async () => {
    const { user } = renderApp('/products');
    await screen.findByText('14 products');

    await user.selectOptions(screen.getByLabelText('Category'), 'Kitchen');
    await user.selectOptions(screen.getByLabelText('Sort by'), 'Price: high to low');

    expect(productNames()).toEqual(['Chef Knife', 'Cast Iron Skillet', 'Ceramic Pour-Over']);
  });

  it('adds a product to the cart from the list', async () => {
    const { user } = renderApp('/products');
    await screen.findByText('14 products');

    await user.click(screen.getByRole('button', { name: 'Add Fountain Pen to cart' }));

    expect(screen.getByRole('link', { name: 'Cart, 1 item' })).toBeInTheDocument();
    expect(screen.getByText('Added Fountain Pen to your cart')).toBeInTheDocument();
  });

  it('does not offer products that are out of stock', async () => {
    renderApp('/products');
    expect(await screen.findByRole('button', { name: 'Add Folding Camp Stool to cart' })).toBeDisabled();
  });

  it('comes back to the list without loading it again', async () => {
    const api = createMemoryClient({ now: () => FIXED_NOW });
    const listProducts = vi.spyOn(api, 'listProducts');
    const { user } = renderApp('/products', { api });
    await screen.findByText('14 products');

    await user.click(screen.getByRole('link', { name: 'Fountain Pen' }));
    await screen.findByRole('heading', { level: 1, name: 'Fountain Pen' });
    await user.click(screen.getByRole('link', { name: '← Back to products' }));

    expect(await screen.findByText('14 products')).toBeInTheDocument();
    expect(listProducts).toHaveBeenCalledTimes(1);
  });

  it('marks products that are running low', async () => {
    renderApp('/products');
    await screen.findByText('14 products');

    const lamp = screen.getByRole('article', { name: 'Brass Desk Lamp' });
    expect(within(lamp).getByText('Only 5 left')).toBeInTheDocument();
    expect(within(screen.getByRole('article', { name: 'Fountain Pen' })).queryByText(/left/)).not.toBeInTheDocument();
  });

  it('reports a settled search and adds from the list', async () => {
    const { user, events } = renderApp('/products');
    await screen.findByText('14 products');

    await user.type(screen.getByLabelText('Search products'), 'desk lamp');
    await screen.findByText('1 product');
    await user.click(screen.getByRole('button', { name: 'Add Brass Desk Lamp to cart' }));

    expect(events.map(({ at: _at, ...event }) => event)).toEqual([
      { name: 'search', query: 'desk lamp', results: 1 },
      { name: 'add_to_cart', productId: 'p-103', quantity: 1, source: 'list' },
    ]);
  });
});
