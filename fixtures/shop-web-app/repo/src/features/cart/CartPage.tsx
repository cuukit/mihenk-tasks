import { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { Modal } from '../../components/Modal';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { pluralize } from '../../utils/strings';
import { useCart } from './CartContext';
import { CartLineItem } from './CartLineItem';
import { CartSummary } from './CartSummary';
import './cart.css';

export function CartPage() {
  const { cart, totals, dispatch } = useCart();
  const [confirmingClear, setConfirmingClear] = useState(false);
  useDocumentTitle('Cart');

  if (cart.lines.length === 0) {
    return (
      <EmptyState title="Your cart is empty">
        <p>
          <Link to="/products">Browse products</Link>
        </p>
      </EmptyState>
    );
  }

  return (
    <div className="cart-page">
      <div>
        <h1>Cart</h1>
        <p className="muted">{pluralize(totals.itemCount, 'item')}</p>
        <ul className="cart-lines" aria-label="Cart items">
          {cart.lines.map((line) => (
            <CartLineItem key={line.productId} line={line} />
          ))}
        </ul>
        <Button variant="link" onClick={() => setConfirmingClear(true)}>
          Empty cart
        </Button>
      </div>
      <aside>
        <CartSummary totals={totals} />
        <Link to="/checkout" className="btn btn--primary btn--md cart-page__checkout">
          Go to checkout
        </Link>
      </aside>
      <Modal
        open={confirmingClear}
        title="Empty your cart?"
        onClose={() => setConfirmingClear(false)}
        actions={
          <>
            <Button onClick={() => setConfirmingClear(false)}>Keep items</Button>
            <Button
              variant="danger"
              onClick={() => {
                dispatch({ type: 'clear' });
                setConfirmingClear(false);
              }}
            >
              Empty cart
            </Button>
          </>
        }
      >
        <p>This removes every item from your cart.</p>
      </Modal>
    </div>
  );
}
