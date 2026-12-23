import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '../../test/renderApp';

async function startCheckout() {
  const app = renderApp('/products/p-108');
  await screen.findByRole('heading', { level: 1, name: 'Fountain Pen' });
  await app.user.click(screen.getByRole('button', { name: 'Add to cart' }));
  await app.user.click(screen.getByRole('link', { name: /^Cart/ }));
  await app.user.click(screen.getByRole('link', { name: 'Go to checkout' }));
  await screen.findByRole('heading', { name: 'Checkout' });
  return app;
}

describe('CheckoutPage', () => {
  it('shows every error and focuses the first invalid field', async () => {
    const { user } = await startCheckout();

    await user.click(screen.getByRole('button', { name: 'Place order' }));

    expect(screen.getByText('Enter your full name')).toBeInTheDocument();
    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
    expect(screen.getByText('Enter a valid postal code')).toBeInTheDocument();
    expect(screen.getByLabelText('Full name')).toHaveFocus();
    expect(screen.getByLabelText('Full name')).toBeInvalid();
  });

  it('checks the postal code against the chosen country', async () => {
    const { user } = await startCheckout();

    await user.type(screen.getByLabelText('Postal code'), 'SW1A 1AA');
    await user.click(screen.getByRole('button', { name: 'Place order' }));
    expect(screen.getByText('Enter a valid postal code')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Country'), 'United Kingdom');
    await user.click(screen.getByRole('button', { name: 'Place order' }));
    expect(screen.queryByText('Enter a valid postal code')).not.toBeInTheDocument();
  });

  it('places the order and shows the confirmation', async () => {
    const { user, api } = await startCheckout();

    await user.type(screen.getByLabelText('Full name'), 'Ada Lovelace');
    await user.type(screen.getByLabelText('Email'), 'ada@example.com');
    await user.type(screen.getByLabelText('Address'), '12 Analytical Row');
    await user.type(screen.getByLabelText('City'), 'Springfield');
    await user.type(screen.getByLabelText('Postal code'), '62704');
    await user.click(screen.getByRole('button', { name: 'Place order' }));

    expect(await screen.findByRole('heading', { name: 'Thank you for your order' })).toBeInTheDocument();
    expect(screen.getByText(/Order number/)).toHaveTextContent('Order number 100231, placed Mar 5, 2026, 2:30 PM.');
    expect(screen.getByText(/Total paid/)).toHaveTextContent('$42.99');
    expect(api.orders[0].lines).toEqual([
      { productId: 'p-108', quantity: 1, unitPrice: 3800, name: 'Fountain Pen' },
    ]);
    expect(screen.queryByRole('link', { name: /items/ })).not.toBeInTheDocument();
  });

  it('tells the customer when the order ships and until when it can be returned', async () => {
    const { user } = await startCheckout();
    expect(screen.getByText('Order within 4 hrs 30 mins and it ships today.')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Full name'), 'Ada Lovelace');
    await user.type(screen.getByLabelText('Email'), 'ada@example.com');
    await user.type(screen.getByLabelText('Address'), '12 Analytical Row');
    await user.type(screen.getByLabelText('City'), 'Springfield');
    await user.type(screen.getByLabelText('Postal code'), '62704');
    await user.click(screen.getByRole('button', { name: 'Place order' }));

    await screen.findByRole('heading', { name: 'Thank you for your order' });
    expect(screen.getByText('Your order ships today.')).toBeInTheDocument();
    expect(screen.getByText(/You can return items until/)).toHaveTextContent('You can return items until Apr 4, 2026.');
  });

  it('remembers the order on this device and reports it', async () => {
    const { user, events } = await startCheckout();

    await user.type(screen.getByLabelText('Full name'), 'Ada Lovelace');
    await user.type(screen.getByLabelText('Email'), 'ada@example.com');
    await user.type(screen.getByLabelText('Address'), '12 Analytical Row');
    await user.type(screen.getByLabelText('City'), 'Springfield');
    await user.type(screen.getByLabelText('Postal code'), '62704');
    await user.click(screen.getByRole('button', { name: 'Place order' }));
    await screen.findByRole('heading', { name: 'Thank you for your order' });

    expect(events.map((e) => e.name)).toEqual(['product_viewed', 'add_to_cart', 'checkout_started', 'order_placed']);
    expect(events.at(-1)).toMatchObject({ orderId: 'ord_1', total: 4299 });

    await user.click(screen.getByRole('link', { name: 'See all your orders' }));
    expect(await screen.findByRole('row', { name: /^#100231/ })).toHaveTextContent('$42.99');
  });
});
