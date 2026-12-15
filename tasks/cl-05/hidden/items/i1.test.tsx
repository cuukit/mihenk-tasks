// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { setup } from './support';

const table = () => screen.findByRole('table', { name: 'All orders' });
const numbers = () =>
  within(screen.getByRole('table', { name: 'All orders' }))
    .queryAllByRole('row')
    .slice(1)
    .map((r) => within(r).getAllByRole('cell')[0].textContent)
    .filter((text) => text !== 'No orders match.');
const row = (number: string) => screen.getByRole('row', { name: new RegExp(`^#${number}`) });

describe('search', () => {
  it('finds orders by number or by customer name, ignoring case', async () => {
    const { user } = setup();
    await table();
    const search = screen.getByLabelText('Search orders');

    await user.type(search, '10050');
    expect(numbers()).toEqual(['#100501', '#100502', '#100503', '#100504']);
    await user.clear(search);
    await user.type(search, '100503');
    expect(numbers()).toEqual(['#100503']);
    await user.clear(search);
    await user.type(search, 'grace');
    expect(numbers()).toEqual(['#100502']);
    await user.clear(search);
    await user.type(search, 'HOPPER');
    expect(numbers()).toEqual(['#100502']);
  });

  it('combines with the status filter, and the export follows what is listed', async () => {
    const { user } = setup();
    await table();
    await user.type(screen.getByLabelText('Search orders'), 'Ada');
    expect(numbers()).toEqual(['#100501', '#100504']);
    await user.selectOptions(screen.getByLabelText('Status'), 'Delivered');
    expect(numbers()).toEqual(['#100504']);

    await user.click(screen.getByRole('button', { name: 'Export CSV' }));
    const dialog = screen.getByRole('dialog', { name: 'Export orders' });
    const lines = (within(dialog).getByLabelText('CSV') as HTMLTextAreaElement).value.split('\n');
    expect(lines).toHaveLength(2);
    expect(lines[1]).toMatch(/^100504,/);
  });
});
