import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from '../../test/renderApp';

describe('ProductDetailPage', () => {
  it('shows the product and adds the chosen quantity', async () => {
    const { user } = renderApp('/products/p-104');

    expect(await screen.findByRole('heading', { level: 1, name: 'Dot Grid Notebook' })).toBeInTheDocument();
    expect(screen.getByText('$14.00')).toBeInTheDocument();
    expect(screen.getByText('In stock (150 left)')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Increase quantity' }));
    await user.click(screen.getByRole('button', { name: 'Increase quantity' }));
    await user.click(screen.getByRole('button', { name: 'Add to cart' }));

    expect(screen.getByText('Added Dot Grid Notebook to your cart')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Cart, 3 items' })).toBeInTheDocument();
  });

  it('says so when the product does not exist', async () => {
    renderApp('/products/nope');
    expect(await screen.findByRole('heading', { name: 'Product not found' })).toBeInTheDocument();
  });

  it('promises dispatch and returns', async () => {
    renderApp('/products/p-104');
    await screen.findByRole('heading', { level: 1, name: 'Dot Grid Notebook' });

    expect(screen.getByText('Order within 4 hrs 30 mins and it ships today.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Free 30-day returns' })).toHaveAttribute('href', '/returns');
  });

  it('says when a late order ships', async () => {
    // Friday, 4 PM in Columbus.
    renderApp('/products/p-104', { now: new Date('2026-02-13T21:00:00.000Z') });
    await screen.findByRole('heading', { level: 1, name: 'Dot Grid Notebook' });

    expect(screen.getByText('Order now and it ships Monday.')).toBeInTheDocument();
  });

  it('shows reviews, newest first', async () => {
    renderApp('/products/p-102');
    const reviews = await screen.findByRole('list', { name: 'Reviews' });

    const items = within(reviews).getAllByRole('article');
    expect(items.map((item) => item.getAttribute('aria-label'))).toEqual(['Review by Dev P.', 'Review by Marta K.']);
    expect(items[0]).toHaveTextContent('Sep 2, 2026');
    expect(within(items[0]).getByRole('img', { name: 'Rated 4 out of 5' })).toBeInTheDocument();
  });

  it('checks a review before posting it and then shows it on top', async () => {
    const { user, events } = renderApp('/products/p-104');
    const form = await screen.findByRole('form', { name: 'Write a review' });

    await user.click(within(form).getByRole('button', { name: 'Post review' }));
    expect(within(form).getByText('Enter your name')).toBeInTheDocument();
    expect(within(form).getByText('Choose a rating')).toBeInTheDocument();
    expect(within(form).getByLabelText('Your name')).toHaveFocus();

    await user.type(within(form).getByLabelText('Your name'), 'Kim');
    await user.selectOptions(within(form).getByLabelText('Rating'), '4 stars');
    await user.type(within(form).getByLabelText('Review'), 'Good paper, the dots are faint enough.');
    await user.click(within(form).getByRole('button', { name: 'Post review' }));

    expect(await screen.findByText('Thanks for your review')).toBeInTheDocument();
    const first = within(screen.getByRole('list', { name: 'Reviews' })).getAllByRole('article')[0];
    expect(first).toHaveAccessibleName('Review by Kim');
    expect(first).toHaveTextContent('Mar 5, 2026');
    expect(events.at(-1)).toMatchObject({ name: 'review_submitted', productId: 'p-104', rating: 4 });
  });

  it('saves a product for later', async () => {
    const { user } = renderApp('/products/p-108');
    await screen.findByRole('heading', { level: 1, name: 'Fountain Pen' });

    await user.click(screen.getByRole('button', { name: 'Save for later' }));

    expect(screen.getByRole('button', { name: 'Saved' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('link', { name: 'Saved, 1 item' })).toBeInTheDocument();
  });
});
