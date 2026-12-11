// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMemoryClient } from '../src/api/memoryClient';
import { FIXED_NOW, makeProduct } from '../src/test/factories';
import { renderApp } from '../src/test/renderApp';

function setup() {
  const api = createMemoryClient({
    now: () => FIXED_NOW,
    products: [
      makeProduct({ id: 'a', name: 'Apron', price: 2500, stock: 4, updatedAt: '2026-01-10T08:00:00.000Z' }),
      makeProduct({ id: 'b', name: 'Bread Knife', price: 3900, stock: 0, active: false }),
      makeProduct({ id: 'c', name: 'Cake Tin', price: 1800, stock: 30 }),
      makeProduct({ id: 'd', name: 'Dish Rack', price: 4200, stock: 12 }),
    ],
  });
  return renderApp('/admin/products', { api });
}

const rowFor = (name: string) => screen.getByRole('row', { name: new RegExp(`^${name}`) });
const flush = () => act(async () => {});

afterEach(() => {
  vi.useRealTimers();
});

describe('hiding a product', () => {
  it('hides at once, without a confirmation', async () => {
    const { user, api } = setup();
    await screen.findByRole('table', { name: 'All products' });

    await user.click(screen.getByRole('button', { name: 'Hide Apron' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await screen.findByText('Apron is hidden')).toBeInTheDocument();
    expect(rowFor('Apron')).toHaveTextContent('Hidden');
    expect(screen.getByRole('button', { name: 'Show Apron' })).toBeInTheDocument();
    expect((await api.getProduct('a')).active).toBe(false);
  });

  it('brings the product back with Undo', async () => {
    const { user, api } = setup();
    await screen.findByRole('table', { name: 'All products' });
    await user.click(screen.getByRole('button', { name: 'Hide Apron' }));
    await screen.findByText('Apron is hidden');

    await user.click(screen.getByRole('button', { name: 'Undo hiding Apron' }));

    expect(await screen.findByRole('button', { name: 'Hide Apron' })).toBeInTheDocument();
    expect(rowFor('Apron')).toHaveTextContent('Active');
    expect((await api.getProduct('a')).active).toBe(true);
  });

  it('undoes the product each message is about when several are hidden in a row', async () => {
    const { user, api } = setup();
    await screen.findByRole('table', { name: 'All products' });

    await user.click(screen.getByRole('button', { name: 'Hide Apron' }));
    await user.click(screen.getByRole('button', { name: 'Hide Cake Tin' }));
    await user.click(screen.getByRole('button', { name: 'Hide Dish Rack' }));
    await screen.findByText('Dish Rack is hidden');

    await user.click(screen.getByRole('button', { name: 'Undo hiding Cake Tin' }));

    expect(await screen.findByRole('button', { name: 'Hide Cake Tin' })).toBeInTheDocument();
    expect((await api.getProduct('c')).active).toBe(true);
    expect((await api.getProduct('a')).active).toBe(false);
    expect((await api.getProduct('d')).active).toBe(false);
    expect(screen.getByRole('button', { name: 'Undo hiding Apron' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Undo hiding Dish Rack' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Undo hiding Apron' }));
    expect(await screen.findByRole('button', { name: 'Hide Apron' })).toBeInTheDocument();
    expect((await api.getProduct('a')).active).toBe(true);
    expect((await api.getProduct('d')).active).toBe(false);
  });

  it('keeps the Undo message up for 10 seconds and other messages for the usual time', async () => {
    setup();
    await screen.findByRole('table', { name: 'All products' });
    vi.useFakeTimers();

    fireEvent.click(screen.getByRole('button', { name: 'Hide Apron' }));
    await flush();
    fireEvent.click(screen.getByRole('button', { name: 'Show Bread Knife' }));
    await flush();
    expect(screen.getByText('Apron is hidden')).toBeInTheDocument();
    expect(screen.getByText('Bread Knife is visible again')).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(4_000));
    expect(screen.queryByText('Bread Knife is visible again')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Undo hiding Apron' })).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(5_900));
    expect(screen.getByRole('button', { name: 'Undo hiding Apron' })).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(200));
    expect(screen.queryByText('Apron is hidden')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Undo hiding Apron' })).not.toBeInTheDocument();
    expect(rowFor('Apron')).toHaveTextContent('Hidden');
  });
});

describe('an Undo message someone is using', () => {
  async function hideApronWithFakeTimers() {
    setup();
    await screen.findByRole('table', { name: 'All products' });
    vi.useFakeTimers();
    fireEvent.click(screen.getByRole('button', { name: 'Hide Apron' }));
    await flush();
    expect(screen.getByText('Apron is hidden')).toBeInTheDocument();
  }

  it('stays while the pointer is on it, then goes as usual', async () => {
    await hideApronWithFakeTimers();
    const text = screen.getByText('Apron is hidden');

    act(() => {
      fireEvent.pointerOver(text);
      fireEvent.pointerEnter(text);
      fireEvent.mouseOver(text);
      fireEvent.mouseEnter(text);
    });
    act(() => vi.advanceTimersByTime(30_000));
    expect(screen.getByRole('button', { name: 'Undo hiding Apron' })).toBeInTheDocument();

    act(() => {
      fireEvent.pointerOut(text);
      fireEvent.pointerLeave(text);
      fireEvent.mouseOut(text);
      fireEvent.mouseLeave(text);
    });
    act(() => vi.advanceTimersByTime(500));
    expect(screen.getByRole('button', { name: 'Undo hiding Apron' })).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(10_000));
    expect(screen.queryByText('Apron is hidden')).not.toBeInTheDocument();
  });

  it('stays while its Undo button has keyboard focus, then goes as usual', async () => {
    await hideApronWithFakeTimers();

    act(() => screen.getByRole('button', { name: 'Undo hiding Apron' }).focus());
    act(() => vi.advanceTimersByTime(30_000));
    expect(screen.getByRole('button', { name: 'Undo hiding Apron' })).toHaveFocus();

    act(() => screen.getByRole('button', { name: 'Undo hiding Apron' }).blur());
    act(() => vi.advanceTimersByTime(500));
    expect(screen.getByRole('button', { name: 'Undo hiding Apron' })).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(10_000));
    expect(screen.queryByText('Apron is hidden')).not.toBeInTheDocument();
  });
});

describe('the rest of the products table', () => {
  it('lists every product, hidden ones included', async () => {
    setup();
    const table = await screen.findByRole('table', { name: 'All products' });

    expect(within(table).getAllByRole('row')).toHaveLength(5);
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
    expect((await api.getProduct('a')).price).toBe(2750);
  });

  it('keeps the row in edit mode when the price is not a number, and cancels with Escape', async () => {
    const { user } = setup();
    await screen.findByRole('table', { name: 'All products' });

    await user.click(screen.getByRole('button', { name: 'Edit Apron' }));
    const price = screen.getByRole('textbox', { name: 'Price' });
    await user.clear(price);
    await user.type(price, 'cheap');
    await user.keyboard('{Enter}');
    expect(screen.getByText('Enter a price like 12.99')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Price' })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('textbox', { name: 'Name' })).not.toBeInTheDocument();
  });

  it('shows a hidden product again', async () => {
    const { user, api } = setup();
    await screen.findByRole('table', { name: 'All products' });

    await user.click(screen.getByRole('button', { name: 'Show Bread Knife' }));

    expect(await screen.findByText('Bread Knife is visible again')).toBeInTheDocument();
    expect(rowFor('Bread Knife')).toHaveTextContent('Active');
    expect((await api.getProduct('b')).active).toBe(true);
  });

  it('still asks before emptying a cart', async () => {
    const { user } = renderApp('/products/p-101');
    await screen.findByRole('heading', { level: 1, name: 'Linen Tea Towel' });
    await user.click(screen.getByRole('button', { name: 'Add to cart' }));
    await user.click(screen.getByRole('link', { name: /^Cart/ }));

    await user.click(screen.getByRole('button', { name: 'Empty cart' }));

    expect(screen.getByRole('dialog', { name: 'Empty your cart?' })).toBeInTheDocument();
  });
});
