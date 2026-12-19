// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { describe, expect, it } from 'vitest';
import { expressOption, LARGE, standardOption, startCheckout, summaryRow } from './support';

describe('the checkout summary follows the delivery choice', () => {
  it('charges $14.99 for express and goes back to standard', async () => {
    const { user } = await startCheckout();
    expect(summaryRow('Shipping')).toHaveTextContent('$4.99');

    await user.click(expressOption());
    expect(summaryRow('Subtotal')).toHaveTextContent('$38.00');
    expect(summaryRow('Shipping')).toHaveTextContent('$14.99');
    expect(summaryRow('Total')).toHaveTextContent('$52.99');

    await user.click(standardOption());
    expect(summaryRow('Shipping')).toHaveTextContent('$4.99');
    expect(summaryRow('Total')).toHaveTextContent('$42.99');
  });

  it('charges express on a cart that would ship free', async () => {
    const { user } = await startCheckout(LARGE);
    expect(summaryRow('Shipping')).toHaveTextContent('Free');

    await user.click(expressOption());
    expect(summaryRow('Shipping')).toHaveTextContent('$14.99');
    expect(summaryRow('Total')).toHaveTextContent('$103.99');

    await user.click(standardOption());
    expect(summaryRow('Shipping')).toHaveTextContent('Free');
    expect(summaryRow('Total')).toHaveTextContent('$89.00');
  });
});
