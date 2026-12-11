// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { createMemoryClient } from '../src/api/memoryClient';
import { FIXED_NOW, makeOrder, makeProduct } from '../src/test/factories';
import { renderApp } from '../src/test/renderApp';

function memoryApi() {
  return createMemoryClient({
    now: () => FIXED_NOW,
    products: [
      makeProduct({ id: 'lamp', name: 'Brass Floor Lamp', price: 123456, stock: 5, featuredRank: 1, updatedAt: '2026-01-10T08:00:00.000Z' }),
      makeProduct({ id: 'knife', name: 'Pocket Knife', price: 4900, stock: 9, featuredRank: 2, updatedAt: '2025-11-23T08:00:00.000Z' }),
    ],
    reviews: [
      {
        id: 'r1',
        productId: 'lamp',
        author: 'Jonas',
        rating: 5,
        title: 'Bright',
        body: 'Lights the whole reading corner.',
        createdAt: '2026-02-09T18:00:00.000Z',
      },
    ],
    orders: [
      makeOrder({ id: 'o-admin', number: '100900', placedAt: '2026-01-07T16:45:00.000Z', total: 123456, subtotal: 123456, shipping: 0 }),
    ],
  });
}

const app = (path: string, api = memoryApi()) => renderApp(path, { api });
type User = ReturnType<typeof app>['user'];

const region = () => screen.getByRole('combobox', { name: 'Region' });
const chooseGermany = (user: User) => user.selectOptions(region(), 'Deutschland');
const card = (name: string) => screen.getByRole('heading', { level: 3, name }).closest('li') as HTMLElement;

beforeEach(() => {
  document.documentElement.removeAttribute('lang');
});

describe('region switch', () => {
  it('offers the two regions, defaults to the United States and sets the page language', async () => {
    app('/products');
    await screen.findByRole('heading', { level: 3, name: 'Brass Floor Lamp' });

    expect(region()).toHaveDisplayValue('United States');
    expect(within(region()).getAllByRole('option').map((o) => o.textContent)).toEqual(['United States', 'Deutschland']);
    expect(document.documentElement.lang).toBe('en-US');
    expect(card('Brass Floor Lamp')).toHaveTextContent('$1,234.56');
  });

  it('reformats the product list at once', async () => {
    const { user } = app('/products');
    await screen.findByRole('heading', { level: 3, name: 'Brass Floor Lamp' });

    await chooseGermany(user);

    expect(card('Brass Floor Lamp')).toHaveTextContent('1.234,56 $');
    expect(card('Brass Floor Lamp')).not.toHaveTextContent('$1,234.56');
    expect(card('Pocket Knife')).toHaveTextContent('49,00 $');
    expect(document.documentElement.lang).toBe('de-DE');
  });

  it('reformats the product page', async () => {
    const { user } = app('/products/lamp');
    await screen.findByRole('heading', { level: 1, name: 'Brass Floor Lamp' });

    await chooseGermany(user);

    expect(screen.getByText('1.234,56 $')).toBeInTheDocument();
  });

  it('reformats the cart lines and the order summary', async () => {
    const { user } = app('/products/knife');
    await screen.findByRole('heading', { level: 1, name: 'Pocket Knife' });
    await user.click(screen.getByRole('button', { name: 'Add to cart' }));
    await user.click(screen.getByRole('link', { name: /^Cart/ }));

    await chooseGermany(user);

    const items = screen.getByRole('list', { name: 'Cart items' });
    expect(within(items).getByText('49,00 $ each')).toBeInTheDocument();
    expect(within(items).getByText('49,00 $')).toBeInTheDocument();
    const summary = screen.getByRole('region', { name: 'Order summary' });
    expect(within(summary).getByRole('row', { name: /^Shipping/ })).toHaveTextContent('4,99 $');
    expect(within(summary).getByRole('row', { name: /^Total/ })).toHaveTextContent('53,99 $');
    expect(screen.getByText(/more to get free shipping/)).toHaveTextContent('Add 1,00 $ more to get free shipping.');
  });

  it('reformats checkout and the order confirmation', async () => {
    const { user, api } = app('/products/knife');
    await screen.findByRole('heading', { level: 1, name: 'Pocket Knife' });
    await chooseGermany(user);
    await user.click(screen.getByRole('button', { name: 'Add to cart' }));
    await user.click(screen.getByRole('link', { name: /^Cart/ }));
    await user.click(screen.getByRole('link', { name: 'Go to checkout' }));
    await screen.findByRole('heading', { name: 'Checkout' });

    const summary = screen.getByRole('region', { name: 'Order summary' });
    expect(within(summary).getByRole('row', { name: /^Total/ })).toHaveTextContent('53,99 $');

    await user.type(screen.getByLabelText('Full name'), 'Emmy Noether');
    await user.type(screen.getByLabelText('Email'), 'emmy@example.com');
    await user.type(screen.getByLabelText('Address'), 'Weender Str. 1');
    await user.type(screen.getByLabelText('City'), 'Göttingen');
    await user.selectOptions(screen.getByLabelText('Country'), 'Germany');
    await user.type(screen.getByLabelText('Postal code'), '37073');
    await user.click(screen.getByRole('button', { name: 'Place order' }));

    await screen.findByRole('heading', { name: 'Thank you for your order' });
    expect(screen.getByText(/Order number/)).toHaveTextContent('placed 05.03.2026, 14:30');
    expect(screen.getByText(/Total paid/)).toHaveTextContent('53,99 $');
    expect(screen.getByText(/× Pocket Knife/)).toHaveTextContent('49,00 $');
    expect(screen.getByText(/You can return items until/)).toHaveTextContent('04.04.2026');

    await user.click(screen.getByRole('link', { name: 'See all your orders' }));
    const row = await screen.findByRole('row', { name: new RegExp(`^#${api.orders.at(-1)!.number}`) });
    expect(row).toHaveTextContent('05.03.2026');
    expect(row).toHaveTextContent('53,99 $');
    expect(row).toHaveTextContent('04.04.2026');
    expect(row).not.toHaveTextContent('$53.99');
  });

  it('reformats the product page reviews and the saved list', async () => {
    const { user } = app('/products/lamp');
    await screen.findByRole('heading', { level: 1, name: 'Brass Floor Lamp' });

    await chooseGermany(user);
    expect(screen.getByRole('article', { name: 'Review by Jonas' })).toHaveTextContent('09.02.2026');

    await user.click(screen.getByRole('button', { name: 'Save for later' }));
    await user.click(screen.getByRole('link', { name: /^Saved/ }));

    const saved = await screen.findByRole('list', { name: 'Saved items' });
    expect(saved).toHaveTextContent('1.234,56 $');
    expect(saved).not.toHaveTextContent('$1,234.56');
    expect(await screen.findByText(/at today’s prices/)).toHaveTextContent('1.234,56 $');
  });

  it('reformats the admin orders and the returns policy', async () => {
    const { user } = app('/admin/orders');
    const table = await screen.findByRole('table', { name: 'All orders' });

    await chooseGermany(user);

    const row = within(table).getByRole('row', { name: /^#100900/ });
    expect(row).toHaveTextContent('07.01.2026, 16:45');
    expect(row).toHaveTextContent('1.234,56 $');

    await user.click(screen.getByRole('link', { name: 'Returns' }));
    expect(screen.getByText(/^Last updated/)).toHaveTextContent('03.11.2025');
  });

  it('keeps the finance export as it is', async () => {
    const { user } = app('/admin/orders');
    await screen.findByRole('table', { name: 'All orders' });

    await chooseGermany(user);
    await user.click(screen.getByRole('button', { name: 'Export CSV' }));

    const csv = (screen.getByLabelText('CSV') as HTMLTextAreaElement).value;
    expect(csv.split('\n')[1]).toContain(',1234.56,placed,');
  });

  it('reformats prices and dates in the admin table', async () => {
    const { user } = app('/admin/products');
    await screen.findByRole('table', { name: 'All products' });

    await chooseGermany(user);

    const lamp = screen.getByRole('row', { name: /^Brass Floor Lamp/ });
    expect(lamp).toHaveTextContent('1.234,56 $');
    expect(lamp).toHaveTextContent('10.01.2026');
    expect(screen.getByRole('row', { name: /^Pocket Knife/ })).toHaveTextContent('23.11.2025');
  });

  it('remembers the region when the app is opened again', async () => {
    const api = memoryApi();
    const first = app('/products', api);
    await screen.findByRole('heading', { level: 3, name: 'Brass Floor Lamp' });
    await chooseGermany(first.user);
    first.unmount();
    document.documentElement.removeAttribute('lang');

    const second = app('/products', api);
    await screen.findByRole('heading', { level: 3, name: 'Brass Floor Lamp' });

    expect(region()).toHaveDisplayValue('Deutschland');
    expect(card('Brass Floor Lamp')).toHaveTextContent('1.234,56 $');
    expect(document.documentElement.lang).toBe('de-DE');

    await second.user.selectOptions(region(), 'United States');
    expect(card('Brass Floor Lamp')).toHaveTextContent('$1,234.56');
    expect(document.documentElement.lang).toBe('en-US');
  });
});
