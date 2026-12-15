// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { orders, setup } from './support';

const table = () => screen.findByRole('table', { name: 'All orders' });
const numbers = () =>
  within(screen.getByRole('table', { name: 'All orders' }))
    .queryAllByRole('row')
    .slice(1)
    .map((r) => within(r).getAllByRole('cell')[0].textContent)
    .filter((text) => text !== 'No orders match.');
const row = (number: string) => screen.getByRole('row', { name: new RegExp(`^#${number}`) });

describe('late orders', () => {
  it('marks placed orders waiting more than 48 hours as Late', async () => {
    setup();
    await table();
    expect(within(row('100502')).getByText('Late')).toBeInTheDocument();
    expect(within(row('100501')).queryByText('Late')).not.toBeInTheDocument();
  });

  it('never marks orders that have moved on', async () => {
    setup();
    await table();
    expect(within(row('100503')).queryByText('Late')).not.toBeInTheDocument();
    expect(within(row('100504')).queryByText('Late')).not.toBeInTheDocument();
  });

  it('counts from the app clock, not the machine clock', async () => {
    const list = orders();
    list[0] = { ...list[0], placedAt: '2026-03-03T14:29:00.000Z' };
    list[1] = { ...list[1], placedAt: '2026-03-03T14:31:00.000Z' };
    setup('/admin/orders', list);
    await table();
    expect(within(row('100501')).getByText('Late')).toBeInTheDocument();
    expect(within(row('100502')).queryByText('Late')).not.toBeInTheDocument();
  });
});
