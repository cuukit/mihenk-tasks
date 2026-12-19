// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { deliveryGroup, expressOption, LARGE, standardOption, startCheckout } from './support';

describe('delivery options show their cost', () => {
  it('shows $4.99 for standard and $14.99 for express on a small cart', async () => {
    await startCheckout();
    expect(standardOption()).toBeChecked();
    expect(expressOption()).not.toBeChecked();
    const text = deliveryGroup().textContent ?? '';
    expect(text).toContain('$4.99');
    expect(text).toContain('$14.99');
    expect(text).not.toMatch(/Free/i);
  });

  it('shows Free for standard and still $14.99 for express on a cart that ships free', async () => {
    await startCheckout(LARGE);
    const text = deliveryGroup().textContent ?? '';
    expect(text).toMatch(/Free/i);
    expect(text).toContain('$14.99');
    expect(text).not.toContain('$4.99');
    expect(screen.getByRole('button', { name: 'Place order' })).toBeInTheDocument();
  });
});
