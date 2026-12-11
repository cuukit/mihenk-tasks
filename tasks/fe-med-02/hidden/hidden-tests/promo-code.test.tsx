// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createMemoryClient } from '../src/api/memoryClient';
import { FIXED_NOW, makeProduct } from '../src/test/factories';
import { renderApp } from '../src/test/renderApp';

function app(path: string) {
  const api = createMemoryClient({
    now: () => FIXED_NOW,
    products: [
      makeProduct({ id: 'kettle', name: 'Stovetop Kettle', price: 3333, stock: 20 }),
      makeProduct({ id: 'rug', name: 'Jute Rug', price: 5400, stock: 20 }),
    ],
    promotions: [
      { code: 'SPRING15', percentOff: 15 },
      { code: 'WELCOME10', percentOff: 10 },
    ],
  });
  return renderApp(path, { api });
}

type User = ReturnType<typeof app>['user'];

async function addAndOpenCart(user: User, name: string) {
  await screen.findByRole('heading', { level: 1, name });
  await user.click(screen.getByRole('button', { name: 'Add to cart' }));
  await user.click(screen.getByRole('link', { name: /^Cart/ }));
  await screen.findByRole('heading', { level: 1, name: 'Cart' });
}

const summary = () => screen.getByRole('region', { name: 'Order summary' });
const line = (label: RegExp) => within(summary()).getByRole('row', { name: label });
const NEGATIVE = (amount: string) => new RegExp(`[-−–]\\s?\\${amount}`);

describe('promo codes in the cart', () => {
  it('applies a valid code typed in any case, with spaces', async () => {
    const { user } = app('/products/kettle');
    await addAndOpenCart(user, 'Stovetop Kettle');

    await user.type(screen.getByLabelText('Promo code'), ' spring15 ');
    await user.click(screen.getByRole('button', { name: 'Apply' }));

    expect(await screen.findByText('SPRING15 applied')).toBeInTheDocument();
    expect(line(/^Discount \(SPRING15\)/)).toHaveTextContent(NEGATIVE('$5.00'));
    expect(line(/^Subtotal/)).toHaveTextContent('$33.33');
    expect(line(/^Shipping/)).toHaveTextContent('$4.99');
    expect(line(/^Total/)).toHaveTextContent('$33.32');
    expect(screen.queryByLabelText('Promo code')).not.toBeInTheDocument();

    const rows = within(summary()).getAllByRole('row').map((row) => row.textContent ?? '');
    expect(rows.findIndex((t) => t.startsWith('Discount'))).toBe(1);
    expect(rows.findIndex((t) => t.startsWith('Shipping'))).toBe(2);
  });

  it('applies the code with Enter', async () => {
    const { user } = app('/products/kettle');
    await addAndOpenCart(user, 'Stovetop Kettle');

    await user.type(screen.getByLabelText('Promo code'), 'SPRING15{Enter}');

    expect(await screen.findByText('SPRING15 applied')).toBeInTheDocument();
    expect(line(/^Total/)).toHaveTextContent('$33.32');
  });

  it('rejects an unknown code accessibly and changes nothing', async () => {
    const { user } = app('/products/kettle');
    await addAndOpenCart(user, 'Stovetop Kettle');

    await user.type(screen.getByLabelText('Promo code'), 'NOPE');
    await user.click(screen.getByRole('button', { name: 'Apply' }));

    expect(await screen.findByText('This code is not valid.')).toBeInTheDocument();
    const field = screen.getByLabelText('Promo code');
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field).toHaveAccessibleDescription('This code is not valid.');
    expect(within(summary()).queryByRole('row', { name: /^Discount/ })).not.toBeInTheDocument();
    expect(line(/^Total/)).toHaveTextContent('$38.32');
  });

  it('keeps the discount in step with the cart after the code is applied', async () => {
    const { user } = app('/products/kettle');
    await addAndOpenCart(user, 'Stovetop Kettle');
    await user.type(screen.getByLabelText('Promo code'), 'SPRING15');
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    await screen.findByText('SPRING15 applied');

    await user.click(screen.getByRole('button', { name: 'Increase quantity for stovetop kettle' }));

    expect(line(/^Subtotal/)).toHaveTextContent('$66.66');
    expect(line(/^Discount \(SPRING15\)/)).toHaveTextContent(NEGATIVE('$10.00'));
    expect(line(/^Shipping/)).toHaveTextContent('Free');
    expect(line(/^Total/)).toHaveTextContent('$56.66');

    await user.click(screen.getByRole('button', { name: 'Decrease quantity for stovetop kettle' }));

    expect(line(/^Discount \(SPRING15\)/)).toHaveTextContent(NEGATIVE('$5.00'));
    expect(line(/^Total/)).toHaveTextContent('$33.32');
  });

  it('removes an applied code', async () => {
    const { user } = app('/products/kettle');
    await addAndOpenCart(user, 'Stovetop Kettle');
    await user.type(screen.getByLabelText('Promo code'), 'SPRING15');
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    await screen.findByText('SPRING15 applied');

    await user.click(screen.getByRole('button', { name: 'Remove code' }));

    expect(within(summary()).queryByRole('row', { name: /^Discount/ })).not.toBeInTheDocument();
    expect(line(/^Total/)).toHaveTextContent('$38.32');
    expect(screen.getByLabelText('Promo code')).toBeInTheDocument();
    expect(screen.queryByText('SPRING15 applied')).not.toBeInTheDocument();
  });

  it('decides free shipping on the subtotal before the discount', async () => {
    const { user } = app('/products/rug');
    await addAndOpenCart(user, 'Jute Rug');

    await user.type(screen.getByLabelText('Promo code'), 'welcome10');
    await user.click(screen.getByRole('button', { name: 'Apply' }));

    expect(await screen.findByText('WELCOME10 applied')).toBeInTheDocument();
    expect(line(/^Discount \(WELCOME10\)/)).toHaveTextContent(NEGATIVE('$5.40'));
    expect(line(/^Shipping/)).toHaveTextContent('Free');
    expect(line(/^Total/)).toHaveTextContent('$48.60');
  });

  it('carries the code through checkout and starts the next cart without it', async () => {
    const { user, api } = app('/products/kettle');
    await addAndOpenCart(user, 'Stovetop Kettle');
    await user.type(screen.getByLabelText('Promo code'), 'SPRING15');
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    await screen.findByText('SPRING15 applied');

    await user.click(screen.getByRole('link', { name: 'Go to checkout' }));
    await screen.findByRole('heading', { name: 'Checkout' });
    expect(line(/^Discount \(SPRING15\)/)).toHaveTextContent(NEGATIVE('$5.00'));
    expect(line(/^Total/)).toHaveTextContent('$33.32');

    await user.type(screen.getByLabelText('Full name'), 'Grace Hopper');
    await user.type(screen.getByLabelText('Email'), 'grace@example.com');
    await user.type(screen.getByLabelText('Address'), '1 Compiler Way');
    await user.type(screen.getByLabelText('City'), 'Arlington');
    await user.type(screen.getByLabelText('Postal code'), '22201');
    await user.click(screen.getByRole('button', { name: 'Place order' }));

    expect(await screen.findByRole('heading', { name: 'Thank you for your order' })).toBeInTheDocument();
    expect(screen.getByText(/Total paid/)).toHaveTextContent('$33.32');
    expect(api.orders[0].discount).toBe(500);

    await user.click(screen.getByRole('link', { name: 'Continue shopping' }));
    await user.click(await screen.findByRole('link', { name: 'Stovetop Kettle' }));
    await addAndOpenCart(user, 'Stovetop Kettle');
    expect(within(summary()).queryByRole('row', { name: /^Discount/ })).not.toBeInTheDocument();
    expect(screen.getByLabelText('Promo code')).toHaveValue('');
    expect(line(/^Total/)).toHaveTextContent('$38.32');
  });
});
