import { NavLink } from 'react-router';

export function AdminNav() {
  return (
    <nav aria-label="Admin" className="admin-nav">
      <NavLink to="/admin/products">Manage products</NavLink>
      <NavLink to="/admin/orders">Manage orders</NavLink>
    </nav>
  );
}
