import { Link, useParams } from 'react-router';
import { useApi } from '../../api/client';
import { ErrorMessage } from '../../components/ErrorMessage';
import { Spinner } from '../../components/Spinner';
import { useAsync } from '../../hooks/useAsync';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { formatDate, formatDateTime } from '../../utils/dates';
import { formatMoney } from '../../utils/money';
import { returnByDate } from '../orders/returns';
import { dispatchConfirmation } from '../shipping/dispatch';

export function OrderConfirmationPage() {
  const { orderId = '' } = useParams();
  const api = useApi();
  const [state] = useAsync(() => api.getOrder(orderId), [api, orderId]);
  useDocumentTitle('Order placed');

  if (state.status === 'loading') return <Spinner />;
  if (state.status === 'error') return <ErrorMessage error={state.error} />;

  const order = state.data;
  return (
    <section className="order-confirmation">
      <h1>Thank you for your order</h1>
      <p>
        Order number <strong>{order.number}</strong>, placed {formatDateTime(order.placedAt)}. A confirmation is on its
        way to {order.customer.email}.
      </p>
      <ul>
        {order.lines.map((line) => (
          <li key={line.productId}>
            {line.quantity} × {line.name} — {formatMoney(line.unitPrice * line.quantity)}
          </li>
        ))}
      </ul>
      <p>
        Total paid: <strong>{formatMoney(order.total)}</strong>
      </p>
      {order.status === 'placed' && <p>{dispatchConfirmation(new Date(order.placedAt))}</p>}
      <p className="order-confirmation__returns">
        You can return items until {formatDate(returnByDate(order.placedAt))}. <Link to="/returns">Returns policy</Link>
      </p>
      <p>
        <Link to="/products">Continue shopping</Link> · <Link to="/orders">See all your orders</Link>
      </p>
    </section>
  );
}
