import { Link, NavLink, Outlet } from 'react-router';
import { useCart } from '../features/cart/CartContext';
import { useSavedItems } from '../features/saved/SavedItemsContext';
import { pluralize } from '../utils/strings';
import './Layout.css';

export function Layout() {
  const { totals } = useCart();
  const { items: saved } = useSavedItems();
  return (
    <div className="layout">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <header className="site-header">
        <Link to="/products" className="site-header__brand">
          Northwind Goods
        </Link>
        <nav aria-label="Main">
          <ul className="site-nav">
            <li>
              <NavLink to="/products">Products</NavLink>
            </li>
            <li>
              <NavLink to="/saved" aria-label={saved.length > 0 ? `Saved, ${pluralize(saved.length, 'item')}` : undefined}>
                Saved
                {saved.length > 0 && <span className="badge">{saved.length}</span>}
              </NavLink>
            </li>
            <li>
              <NavLink to="/orders" end>
                Orders
              </NavLink>
            </li>
            <li>
              <NavLink
                to="/cart"
                aria-label={totals.itemCount > 0 ? `Cart, ${pluralize(totals.itemCount, 'item')}` : undefined}
              >
                Cart
                {totals.itemCount > 0 && <span className="badge">{totals.itemCount}</span>}
              </NavLink>
            </li>
            <li>
              <NavLink to="/admin/products">Admin</NavLink>
            </li>
          </ul>
        </nav>
      </header>
      <main id="main" className="site-main">
        <Outlet />
      </main>
      <footer className="site-footer">
        <small>
          © 2026 Northwind Goods. Prices in US dollars. <Link to="/returns">Returns</Link>
        </small>
      </footer>
    </div>
  );
}
