// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createMemoryClient } from '../src/api/memoryClient';
import { FIXED_NOW, makeProduct } from '../src/test/factories';
import { renderApp } from '../src/test/renderApp';

// API order differs from every sort order, and the values trip up text comparison.
function app() {
  const api = createMemoryClient({
    now: () => FIXED_NOW,
    products: [
      makeProduct({ id: 'c', name: 'cherry Pitter', price: 1000, stock: 40, updatedAt: '2026-02-20T10:00:00.000Z' }),
      makeProduct({ id: 'd', name: 'Date Knife', price: 2550, stock: 120, updatedAt: '2025-12-01T10:00:00.000Z' }),
      makeProduct({ id: 'a', name: 'Apple Corer', price: 900, stock: 5, updatedAt: '2026-01-15T10:00:00.000Z' }),
      makeProduct({ id: 'b', name: 'banana Bread Tin', price: 10000, stock: 0, updatedAt: '2026-03-01T10:00:00.000Z' }),
    ],
  });
  return renderApp('/admin/products', { api });
}

async function table() {
  return screen.findByRole('table', { name: 'All products' });
}

async function names() {
  const rows = within(await table()).getAllByRole('row').slice(1);
  return rows.map((row) => within(row).getAllByRole('cell')[0].textContent);
}

const header = (name: string) => screen.getByRole('columnheader', { name: new RegExp(`^${name}`) });
const sortButton = (name: string) => screen.getByRole('button', { name });

describe('admin products table sorting', () => {
  it('keeps the API order and marks nothing as sorted at first', async () => {
    app();
    expect(await names()).toEqual(['cherry Pitter', 'Date Knife', 'Apple Corer', 'banana Bread Tin']);
    for (const name of ['Name', 'Price', 'Stock', 'Updated']) {
      expect(header(name)).toHaveAttribute('aria-sort', 'none');
    }
  });

  it('offers sort buttons only on Name, Price, Stock and Updated', async () => {
    app();
    await table();
    for (const name of ['Name', 'Price', 'Stock', 'Updated']) {
      expect(within(header(name)).getByRole('button', { name })).toBeInTheDocument();
    }
    for (const name of ['Category', 'Status', 'Actions']) {
      expect(within(header(name)).queryByRole('button')).not.toBeInTheDocument();
    }
  });

  it('sorts by name ignoring case, then flips direction', async () => {
    const { user } = app();
    await table();

    await user.click(sortButton('Name'));
    expect(await names()).toEqual(['Apple Corer', 'banana Bread Tin', 'cherry Pitter', 'Date Knife']);
    expect(header('Name')).toHaveAttribute('aria-sort', 'ascending');

    await user.click(sortButton('Name'));
    expect(await names()).toEqual(['Date Knife', 'cherry Pitter', 'banana Bread Tin', 'Apple Corer']);
    expect(header('Name')).toHaveAttribute('aria-sort', 'descending');

    await user.click(sortButton('Name'));
    expect(header('Name')).toHaveAttribute('aria-sort', 'ascending');
  });

  it('sorts price and stock by their numbers', async () => {
    const { user } = app();
    await table();

    await user.click(sortButton('Price'));
    expect(await names()).toEqual(['Apple Corer', 'cherry Pitter', 'Date Knife', 'banana Bread Tin']);

    await user.click(sortButton('Stock'));
    expect(await names()).toEqual(['banana Bread Tin', 'Apple Corer', 'cherry Pitter', 'Date Knife']);
    expect(header('Stock')).toHaveAttribute('aria-sort', 'ascending');
    expect(header('Price')).toHaveAttribute('aria-sort', 'none');
    expect(header('Name')).toHaveAttribute('aria-sort', 'none');

    await user.click(sortButton('Stock'));
    expect(await names()).toEqual(['Date Knife', 'cherry Pitter', 'Apple Corer', 'banana Bread Tin']);
  });

  it('sorts by the updated date', async () => {
    const { user } = app();
    await table();

    await user.click(sortButton('Updated'));
    expect(await names()).toEqual(['Date Knife', 'Apple Corer', 'cherry Pitter', 'banana Bread Tin']);
    await user.click(sortButton('Updated'));
    expect(await names()).toEqual(['banana Bread Tin', 'cherry Pitter', 'Apple Corer', 'Date Knife']);
  });

  it('switching to another column starts ascending', async () => {
    const { user } = app();
    await table();

    await user.click(sortButton('Price'));
    await user.click(sortButton('Price'));
    expect(header('Price')).toHaveAttribute('aria-sort', 'descending');

    await user.click(sortButton('Name'));
    expect(header('Name')).toHaveAttribute('aria-sort', 'ascending');
    expect(header('Price')).toHaveAttribute('aria-sort', 'none');
    expect(await names()).toEqual(['Apple Corer', 'banana Bread Tin', 'cherry Pitter', 'Date Knife']);
  });

  it('moves an edited row to its new place', async () => {
    const { user } = app();
    await table();

    await user.click(sortButton('Price'));
    await user.click(screen.getByRole('button', { name: 'Edit Apple Corer' }));
    const price = screen.getByRole('textbox', { name: 'Price' });
    await user.clear(price);
    await user.type(price, '200');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await screen.findByText('Saved Apple Corer');
    expect(await names()).toEqual(['cherry Pitter', 'Date Knife', 'banana Bread Tin', 'Apple Corer']);
    expect(header('Price')).toHaveAttribute('aria-sort', 'ascending');
  });

  it('sorts from the keyboard', async () => {
    const { user } = app();
    await table();

    sortButton('Stock').focus();
    await user.keyboard('{Enter}');
    expect(header('Stock')).toHaveAttribute('aria-sort', 'ascending');
    await user.keyboard(' ');
    expect(header('Stock')).toHaveAttribute('aria-sort', 'descending');
    expect(await names()).toEqual(['Date Knife', 'cherry Pitter', 'Apple Corer', 'banana Bread Tin']);
  });
});
