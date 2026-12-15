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

describe('order count', () => {
  it('says how many orders are listed, following the filter', async () => {
    const { user } = setup();
    await table();
    expect(screen.getByText('4 orders')).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Status'), 'Placed');
    expect(screen.getByText('2 orders')).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Status'), 'Shipped');
    expect(screen.getByText('1 order')).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Status'), 'Cancelled');
    expect(screen.getByText('0 orders')).toBeInTheDocument();
  });
});
