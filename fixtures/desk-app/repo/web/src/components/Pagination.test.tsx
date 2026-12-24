import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Pagination } from './Pagination.tsx';

describe('Pagination', () => {
  it('shows where we are and disables the ends', () => {
    render(<Pagination page={1} pageSize={20} total={45} onChange={() => {}} />);
    expect(screen.getByText('Page 1 of 3 · 45 tickets')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next page' })).toBeEnabled();
  });

  it('asks for the next page', async () => {
    const onChange = vi.fn();
    render(<Pagination page={2} pageSize={20} total={45} onChange={onChange} />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Next page' }));
    expect(onChange).toHaveBeenCalledWith(3);
  });

  it('counts an empty list as one page', () => {
    render(<Pagination page={1} pageSize={20} total={0} onChange={() => {}} />);
    expect(screen.getByText('Page 1 of 1 · 0 tickets')).toBeInTheDocument();
  });
});
