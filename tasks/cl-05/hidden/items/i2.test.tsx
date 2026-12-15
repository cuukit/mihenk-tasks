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

describe('status filter in the address', () => {
  it('opens with the status from ?status=', async () => {
    setup('/admin/orders?status=shipped');
    await table();
    expect(screen.getByLabelText('Status')).toHaveValue('shipped');
    expect(numbers()).toEqual(['#100503']);
  });

  it('writes the chosen status into the address, and removes it for all statuses', async () => {
    const { user, router } = setup();
    await table();
    await user.selectOptions(screen.getByLabelText('Status'), 'Delivered');
    expect(new URLSearchParams(router.state.location.search).get('status')).toBe('delivered');
    expect(numbers()).toEqual(['#100504']);

    await user.selectOptions(screen.getByLabelText('Status'), 'All statuses');
    expect(new URLSearchParams(router.state.location.search).get('status')).toBeNull();
    expect(numbers()).toHaveLength(4);
  });

  it('ignores a status it does not know', async () => {
    setup('/admin/orders?status=lost');
    await table();
    expect(screen.getByLabelText('Status')).toHaveValue('all');
    expect(numbers()).toHaveLength(4);
  });
});
