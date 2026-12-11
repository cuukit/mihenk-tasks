import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createMemoryClient } from '../../api/memoryClient';
import { FIXED_NOW, makeProduct } from '../../test/factories';
import { renderApp } from '../../test/renderApp';

function setup(path: string) {
  const api = createMemoryClient({
    now: () => FIXED_NOW,
    products: [
      makeProduct({ id: 'mug', name: 'Camp Mug', price: 1800, stock: 4 }),
      makeProduct({ id: 'lamp', name: 'Desk Lamp', price: 12900, stock: 2 }),
    ],
  });
  return renderApp(path, { api });
}

async function saveFromDetail(user: ReturnType<typeof setup>['user'], name: string) {
  await screen.findByRole('heading', { level: 1, name });
  await user.click(screen.getByRole('button', { name: 'Save for later' }));
}

const savedItem = (name: string) =>
  within(screen.getByRole('list', { name: 'Saved items' }))
    .getByRole('link', { name })
    .closest('li') as HTMLElement;

describe('SavedPage', () => {
  it('says so when nothing is saved', () => {
    renderApp('/saved');
    expect(screen.getByRole('heading', { name: 'Nothing saved yet' })).toBeInTheDocument();
  });

  it('lists saved products with today’s price and a total', async () => {
    const { user } = setup('/products/mug');
    await saveFromDetail(user, 'Camp Mug');
    await user.click(screen.getByRole('link', { name: 'Saved, 1 item' }));

    expect(await screen.findByText('1 item, $18.00 at today’s prices.')).toBeInTheDocument();
    expect(savedItem('Camp Mug')).toHaveTextContent('$18.00');
    expect(savedItem('Camp Mug')).not.toHaveTextContent('Price dropped');
  });

  it('points out a price that went down since saving', async () => {
    const first = setup('/products/lamp');
    await saveFromDetail(first.user, 'Desk Lamp');
    first.unmount();
    await first.api.updateProduct('lamp', { price: 9900 });

    renderApp('/saved', { api: first.api });

    expect(await screen.findByText('1 item, $99.00 at today’s prices.')).toBeInTheDocument();
    expect(savedItem('Desk Lamp')).toHaveTextContent('Price dropped');
    expect(savedItem('Desk Lamp')).toHaveTextContent('Was $129.00');
  });

  it('moves an item to the cart', async () => {
    const { user, events } = setup('/products/mug');
    await saveFromDetail(user, 'Camp Mug');
    await user.click(screen.getByRole('link', { name: 'Saved, 1 item' }));

    await user.click(await screen.findByRole('button', { name: 'Move Camp Mug to cart' }));

    expect(screen.getByText('Moved Camp Mug to your cart')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Nothing saved yet' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Cart, 1 item' })).toBeInTheDocument();
    expect(events.at(-1)).toMatchObject({ name: 'add_to_cart', productId: 'mug', source: 'saved' });
  });

  it('saves a cart line for later', async () => {
    const { user } = setup('/products/mug');
    await screen.findByRole('heading', { level: 1, name: 'Camp Mug' });
    await user.click(screen.getByRole('button', { name: 'Add to cart' }));
    await user.click(screen.getByRole('link', { name: /^Cart/ }));

    await user.click(screen.getByRole('button', { name: 'Save Camp Mug for later' }));

    expect(screen.getByRole('heading', { name: 'Your cart is empty' })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Saved, 1 item' }));
    expect(await screen.findByText('1 item, $18.00 at today’s prices.')).toBeInTheDocument();
  });
});
