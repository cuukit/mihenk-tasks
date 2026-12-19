// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithOrders } from './support';

describe('Manage orders shows how each order is sent', () => {
  it('has a Delivery column with Express or Standard', async () => {
    renderWithOrders('/admin/orders');
    const table = await screen.findByRole('table', { name: 'All orders' });
    const headers = within(table).getAllByRole('columnheader').map((h) => h.textContent);
    const column = headers.indexOf('Delivery');
    expect(column).toBeGreaterThanOrEqual(0);

    const cellOf = (number: string) =>
      within(within(table).getByRole('row', { name: new RegExp(`^#${number}`) })).getAllByRole('cell')[column].textContent;
    expect(cellOf('100701')).toBe('Express');
    expect(cellOf('100702')).toBe('Standard');
  });
});
