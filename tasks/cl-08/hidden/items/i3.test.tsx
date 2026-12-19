// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { expressOption, standardOption, startCheckout, summaryRow } from './support';

describe('express is for United States addresses only', () => {
  it('disables express while the country is not the United States', async () => {
    const { user } = await startCheckout();
    expect(expressOption()).toBeEnabled();

    await user.selectOptions(screen.getByLabelText('Country'), 'Germany');
    expect(expressOption()).toBeDisabled();
    expect(standardOption()).toBeChecked();

    await user.selectOptions(screen.getByLabelText('Country'), 'United States');
    expect(expressOption()).toBeEnabled();
    await user.click(expressOption());
    expect(expressOption()).toBeChecked();
  });

  it('goes back to standard when the country changes away from the United States', async () => {
    const { user } = await startCheckout();
    await user.click(expressOption());
    expect(expressOption()).toBeChecked();

    await user.selectOptions(screen.getByLabelText('Country'), 'United Kingdom');
    expect(standardOption()).toBeChecked();
    expect(expressOption()).not.toBeChecked();
    expect(expressOption()).toBeDisabled();
    expect(summaryRow('Shipping')).toHaveTextContent('$4.99');
    expect(summaryRow('Total')).toHaveTextContent('$42.99');
  });
});
