import { formatMoney } from '../../utils/money';
import type { CartTotals } from './totals';

interface CartSummaryProps {
  totals: CartTotals;
  /** The free-shipping nudge only makes sense while the cart can still change. */
  showShippingHint?: boolean;
}

export function CartSummary({ totals, showShippingHint = true }: CartSummaryProps) {
  return (
    <section className="cart-summary" aria-label="Order summary">
      <h2 className="cart-summary__title">Order summary</h2>
      <table className="cart-summary__table">
        <tbody>
          <tr>
            <th scope="row">Subtotal</th>
            <td>{formatMoney(totals.subtotal)}</td>
          </tr>
          <tr>
            <th scope="row">Shipping</th>
            <td>{totals.shipping === 0 ? 'Free' : formatMoney(totals.shipping)}</td>
          </tr>
          <tr className="cart-summary__total">
            <th scope="row">Total</th>
            <td>{formatMoney(totals.total)}</td>
          </tr>
        </tbody>
      </table>
      {showShippingHint && totals.shipping > 0 && (
        <p className="cart-summary__hint">Add {formatMoney(totals.freeShippingRemaining)} more to get free shipping.</p>
      )}
    </section>
  );
}
