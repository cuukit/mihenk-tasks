import { Link } from 'react-router';
import { useAnalytics } from '../../analytics/AnalyticsContext';
import { QuantityInput } from '../../components/QuantityInput';
import { formatMoney } from '../../utils/money';
import { stockBadge } from '../../utils/stock';
import { useSavedItems } from '../saved/SavedItemsContext';
import type { CartLine } from './cartReducer';
import { useCart } from './CartContext';

export function CartLineItem({ line }: { line: CartLine }) {
  const { dispatch } = useCart();
  const { save } = useSavedItems();
  const { track } = useAnalytics();
  const lowStock = stockBadge(line.stock);

  const remove = () => {
    dispatch({ type: 'remove', productId: line.productId });
    track({ name: 'remove_from_cart', productId: line.productId });
  };

  return (
    <li className="cart-line">
      <div className="cart-line__info">
        <Link to={`/products/${line.productId}`} className="cart-line__name">
          {line.name}
        </Link>
        <span className="cart-line__unit">{formatMoney(line.price)} each</span>
        {lowStock && <span className="cart-line__stock">{lowStock}</span>}
      </div>
      <QuantityInput
        label={`Quantity for ${line.name}`}
        value={line.quantity}
        max={line.stock}
        onChange={(quantity) => dispatch({ type: 'setQuantity', productId: line.productId, quantity })}
      />
      <span className="cart-line__total">{formatMoney(line.price * line.quantity)}</span>
      <span className="cart-line__actions">
        <button
          type="button"
          className="cart-line__save"
          aria-label={`Save ${line.name} for later`}
          onClick={() => {
            save({ productId: line.productId, name: line.name, price: line.price });
            remove();
          }}
        >
          Save for later
        </button>
        <button type="button" className="cart-line__remove" aria-label={`Remove ${line.name}`} onClick={remove}>
          Remove
        </button>
      </span>
    </li>
  );
}
