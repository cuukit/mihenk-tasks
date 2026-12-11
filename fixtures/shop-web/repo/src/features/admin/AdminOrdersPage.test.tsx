import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createMemoryClient } from '../../api/memoryClient';
import { FIXED_NOW, makeOrder } from '../../test/factories';
import { renderApp } from '../../test/renderApp';

function setup() {
  const api = createMemoryClient({
    now: () => FIXED_NOW,
    orders: [
      makeOrder({ id: 'o1', number: '100401', placedAt: '2026-03-01T09:15:00.000Z', total: 1899 }),
      makeOrder({
        id: 'o2',
        number: '100402',
        placedAt: '2026-03-03T16:40:00.000Z',
        status: 'shipped',
        customer: { ...makeOrder().customer, fullName: 'Grace Hopper' },
        total: 12900,
        subtotal: 12900,
        shipping: 0,
      }),
    ],
  });
  return renderApp('/admin/orders', { api });
}

const row = (number: string) => screen.getByRole('row', { name: new RegExp(`^#${number}`) });

describe('AdminOrdersPage', () => {
  it('lists every order, newest first', async () => {
    setup();
    const table = await screen.findByRole('table', { name: 'All orders' });

    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows.map((r) => within(r).getAllByRole('cell')[0].textContent)).toEqual(['#100402', '#100401']);
    expect(row('100402')).toHaveTextContent('Mar 3, 2026, 4:40 PM');
    expect(row('100402')).toHaveTextContent('Grace Hopper');
    expect(row('100402')).toHaveTextContent('$129.00');
  });

  it('filters by status', async () => {
    const { user } = setup();
    await screen.findByRole('table', { name: 'All orders' });

    await user.selectOptions(screen.getByLabelText('Status'), 'Shipped');

    expect(screen.getByRole('row', { name: /^#100402/ })).toBeInTheDocument();
    expect(screen.queryByRole('row', { name: /^#100401/ })).not.toBeInTheDocument();
  });

  it('moves an order along', async () => {
    const { user, api } = setup();
    await screen.findByRole('table', { name: 'All orders' });

    await user.click(screen.getByRole('button', { name: 'Mark #100401 shipped' }));

    expect(await screen.findByText('Order #100401 is shipped')).toBeInTheDocument();
    expect(row('100401')).toHaveTextContent('Shipped');
    expect(screen.getByRole('button', { name: 'Mark #100401 delivered' })).toBeInTheDocument();
    expect((await api.getOrder('o1')).status).toBe('shipped');
  });

  it('exports what is listed as CSV', async () => {
    const { user } = setup();
    await screen.findByRole('table', { name: 'All orders' });
    await user.selectOptions(screen.getByLabelText('Status'), 'Placed');

    await user.click(screen.getByRole('button', { name: 'Export CSV' }));

    const dialog = screen.getByRole('dialog', { name: 'Export orders' });
    const lines = (within(dialog).getByLabelText('CSV') as HTMLTextAreaElement).value.split('\n');
    expect(lines).toHaveLength(2);
    expect(lines[1]).toBe('100401,2026-03-01,Ada Lovelace,ada@example.com,US,1,14.00,0.00,4.99,18.99,placed,2026-03-31');
  });
});
