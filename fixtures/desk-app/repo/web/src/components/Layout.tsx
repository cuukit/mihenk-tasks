import type { ReactNode } from 'react';
import { useApi } from '../api/ApiContext.tsx';
import { useUsers } from '../hooks/useUsers.tsx';
import { Link } from '../router.tsx';

export function Layout({ children }: { children: ReactNode }) {
  const api = useApi();
  const { byId } = useUsers();
  const me = api.userId ? byId.get(api.userId) : undefined;
  return (
    <div className="layout">
      <header className="topbar">
        <Link to="/tickets" className="brand">
          Desk
        </Link>
        <nav aria-label="Main">
          <Link to="/dashboard">Dashboard</Link>
          <Link to="/tickets">Tickets</Link>
          <Link to="/tickets/new">New ticket</Link>
          <Link to="/reports">Reports</Link>
          <Link to="/team">Team</Link>
          <Link to="/outbox">Outbox</Link>
        </nav>
        {me && <span className="me">Signed in as {me.name}</span>}
      </header>
      <main>{children}</main>
    </div>
  );
}
