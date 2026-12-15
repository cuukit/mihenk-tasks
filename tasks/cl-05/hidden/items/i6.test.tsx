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

describe('customer country', () => {
  it('shows the country code next to customers outside the United States', async () => {
    setup();
    await table();
    expect(row('100502')).toHaveTextContent('Grace Hopper (GB)');
    expect(row('100503')).toHaveTextContent('Alan Turing (DE)');
  });

  it('shows US customers by name alone', async () => {
    setup();
    await table();
    expect(row('100501')).toHaveTextContent('Ada Lovelace');
    expect(row('100501')).not.toHaveTextContent('(US)');
  });
});
