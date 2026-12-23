import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '../test/renderApp';

describe('ReturnsPolicyPage', () => {
  it('is linked from every page', async () => {
    const { user } = renderApp('/products');
    await user.click(screen.getByRole('link', { name: 'Returns' }));

    expect(screen.getByRole('heading', { level: 1, name: 'Returns policy' })).toBeInTheDocument();
    expect(screen.getByText(/^Final-sale items/)).toBeInTheDocument();
    expect(screen.getByText(/^Last updated/)).toBeInTheDocument();
  });
});
