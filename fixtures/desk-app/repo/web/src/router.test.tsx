import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Link, matchPath, RouterProvider, useRouter } from './router.tsx';

function CurrentPath() {
  return <p>Path: {useRouter().path}</p>;
}

describe('router', () => {
  it('matches patterns with params', () => {
    expect(matchPath('/tickets/:id', '/tickets/7')).toEqual({ id: '7' });
    expect(matchPath('/tickets/:id', '/tickets/7/edit')).toBeNull();
  });

  it('navigates on link clicks', async () => {
    const user = userEvent.setup();
    render(
      <RouterProvider initialPath="/tickets">
        <Link to="/tickets/3">Third</Link>
        <CurrentPath />
      </RouterProvider>,
    );
    await user.click(screen.getByRole('link', { name: 'Third' }));
    expect(screen.getByText('Path: /tickets/3')).toBeInTheDocument();
  });
});
