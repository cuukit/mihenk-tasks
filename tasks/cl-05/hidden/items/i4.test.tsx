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

describe('cancelling an order', () => {
  it('cancels a placed order after confirming', async () => {
    const { user, api } = setup();
    await table();
    await user.click(screen.getByRole('button', { name: 'Cancel #100501' }));
    const dialog = screen.getByRole('dialog', { name: 'Cancel order #100501?' });
    await user.click(within(dialog).getByRole('button', { name: 'Cancel order' }));

    expect(await screen.findByText('Order #100501 is cancelled')).toBeInTheDocument();
    expect(row('100501')).toHaveTextContent('Cancelled');
    expect(screen.queryByRole('button', { name: 'Cancel #100501' })).not.toBeInTheDocument();
    expect((await api.getOrder('a')).status).toBe('cancelled');
  });

  it('keeps the order when the admin changes their mind', async () => {
    const { user, api } = setup();
    await table();
    await user.click(screen.getByRole('button', { name: 'Cancel #100502' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Keep order' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect((await api.getOrder('b')).status).toBe('placed');
  });

  it('offers cancelling only for placed orders', async () => {
    setup();
    await table();
    expect(screen.queryByRole('button', { name: 'Cancel #100503' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancel #100504' })).not.toBeInTheDocument();
  });
});
