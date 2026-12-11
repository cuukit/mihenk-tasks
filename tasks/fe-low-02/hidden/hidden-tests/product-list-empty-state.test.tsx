// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createMemoryClient } from '../src/api/memoryClient';
import { FIXED_NOW, makeProduct, testCategories } from '../src/test/factories';
import { renderApp } from '../src/test/renderApp';

function app() {
  const api = createMemoryClient({
    now: () => FIXED_NOW,
    categories: testCategories,
    products: [
      makeProduct({ name: 'Walnut Board', category: 'kitchen', featuredRank: 1 }),
      makeProduct({ name: 'Brass Lamp', category: 'lighting', featuredRank: 2 }),
      makeProduct({ name: 'Canvas Apron', category: 'textiles', featuredRank: 3 }),
    ],
  });
  return renderApp('/products', { api });
}

const listedNames = () =>
  within(screen.getByRole('list', { name: 'Products' }))
    .getAllByRole('heading', { level: 3 })
    .map((h) => h.textContent);

describe('product list empty state', () => {
  it('explains an empty search instead of showing a blank list', async () => {
    const { user } = app();
    await screen.findByText('3 products');

    await user.type(screen.getByLabelText('Search products'), 'zebra');

    expect(await screen.findByRole('heading', { name: 'No products found' })).toBeInTheDocument();
    expect(screen.getByText('Try a different search or category.')).toBeInTheDocument();
    expect(screen.queryByText('0 products')).not.toBeInTheDocument();
    const list = screen.queryByRole('list', { name: 'Products' });
    expect(list ? within(list).queryAllByRole('listitem') : []).toHaveLength(0);
  });

  it('shows the empty state when the search and the category exclude each other', async () => {
    const { user } = app();
    await screen.findByText('3 products');

    await user.selectOptions(screen.getByLabelText('Category'), 'Lighting');
    await user.type(screen.getByLabelText('Search products'), 'apron');

    expect(await screen.findByRole('heading', { name: 'No products found' })).toBeInTheDocument();
  });

  it('clears the search and the category, keeps the sort, and focuses the search field', async () => {
    const { user } = app();
    await screen.findByText('3 products');

    await user.selectOptions(screen.getByLabelText('Sort by'), 'Name');
    await user.selectOptions(screen.getByLabelText('Category'), 'Lighting');
    await user.type(screen.getByLabelText('Search products'), 'apron');
    await user.click(await screen.findByRole('button', { name: 'Clear filters' }));

    expect(await screen.findByText('3 products')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'No products found' })).not.toBeInTheDocument();
    expect(screen.getByLabelText('Search products')).toHaveValue('');
    expect(screen.getByLabelText('Category')).toHaveDisplayValue('All categories');
    expect(screen.getByLabelText('Sort by')).toHaveDisplayValue('Name');
    expect(listedNames()).toEqual(['Brass Lamp', 'Canvas Apron', 'Walnut Board']);
    expect(screen.getByLabelText('Search products')).toHaveFocus();
  });

  it('works from the keyboard', async () => {
    const { user } = app();
    await screen.findByText('3 products');

    await user.type(screen.getByLabelText('Search products'), 'zebra');
    const clear = await screen.findByRole('button', { name: 'Clear filters' });
    clear.focus();
    await user.keyboard('{Enter}');

    expect(await screen.findByText('3 products')).toBeInTheDocument();
    expect(screen.getByLabelText('Search products')).toHaveFocus();
    await user.keyboard('lamp');
    expect(await screen.findByText('1 product')).toBeInTheDocument();
  });

  it('shows no empty state while products match', async () => {
    app();
    expect(await screen.findByText('3 products')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'No products found' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
  });
});
