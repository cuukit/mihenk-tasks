// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { expressOption, startCheckout, summaryRow } from './support';

describe('the cart page keeps standard delivery', () => {
  it('still shows standard shipping and the free-shipping hint after express was picked at checkout', async () => {
    const { user } = await startCheckout();
    await user.click(expressOption());
    expect(expressOption()).toBeChecked();

    await user.click(screen.getByRole('link', { name: /^Cart/ }));
    await screen.findByRole('heading', { level: 1, name: 'Cart' });
    expect(summaryRow('Shipping')).toHaveTextContent('$4.99');
    expect(summaryRow('Total')).toHaveTextContent('$42.99');
    expect(screen.getByText('Add $12.00 more to get free shipping.')).toBeInTheDocument();
  });
});
