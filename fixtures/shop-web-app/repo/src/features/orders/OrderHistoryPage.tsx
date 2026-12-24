import { Link, useNavigate } from 'react-router';
import { useApi } from '../../api/client';
import { ApiError, type Order } from '../../api/types';
import { useAnalytics } from '../../analytics/AnalyticsContext';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { ErrorMessage } from '../../components/ErrorMessage';
import { Spinner } from '../../components/Spinner';
import { Table, type Column } from '../../components/Table';
import { useToast } from '../../components/Toast';
import { useAsync } from '../../hooks/useAsync';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { useClock } from '../../app/ClockContext';
import { daysBetween, formatDate } from '../../utils/dates';
import { formatPrice, toDollars } from '../../utils/legacyFormat';
import { pluralize } from '../../utils/strings';
import { useCart } from '../cart/CartContext';
import { useRecentOrders } from './recentOrders';
import { RETURN_WINDOW_DAYS } from './returns';
import './orders.css';

const DAY_MS = 24 * 60 * 60 * 1000;

// Returns are accepted for 30 days after the order date.
function returnBy(order: Order): string {
  return formatDate(new Date(Date.parse(order.placedAt) + 30 * DAY_MS).toISOString());
}

const STATUS_LABELS: Record<Order['status'], string> = {
  placed: 'Placed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export function OrderHistoryPage() {
  const api = useApi();
  const navigate = useNavigate();
  const toast = useToast();
  const { track } = useAnalytics();
  const { cart, dispatch } = useCart();
  const now = useClock();
  const [ids] = useRecentOrders();
  const [state] = useAsync(async () => {
    const orders = await Promise.all(
      ids.map((id) =>
        api.getOrder(id).catch((error: unknown) => {
          // An order the API no longer knows (a reset test system) is skipped, not fatal.
          if (error instanceof ApiError && error.status === 404) return null;
          throw error;
        }),
      ),
    );
    return orders.filter((order): order is Order => order !== null);
  }, [api, ids.join(',')]);
  useDocumentTitle('Your orders');

  if (ids.length === 0) {
    return (
      <EmptyState title="No orders yet">
        <p>Orders you place on this device show up here.</p>
      </EmptyState>
    );
  }
  if (state.status === 'loading') return <Spinner label="Loading your orders…" />;
  if (state.status === 'error') return <ErrorMessage error={state.error} />;

  const buyAgain = async (order: Order) => {
    let added = 0;
    let missing = 0;
    for (const line of order.lines) {
      const product = await api.getProduct(line.productId).catch(() => null);
      if (!product || !product.active || product.stock === 0) {
        missing += 1;
        continue;
      }
      // The cart stops at what is in stock; say how many really went in.
      const inCart = cart.lines.find((l) => l.productId === product.id)?.quantity ?? 0;
      const quantity = Math.min(line.quantity, Math.max(0, product.stock - inCart));
      if (quantity === 0) continue;
      dispatch({ type: 'add', product, quantity });
      track({ name: 'add_to_cart', productId: product.id, quantity, source: 'reorder' });
      added += quantity;
    }
    toast.show(
      missing > 0
        ? `Added ${pluralize(added, 'item')} to your cart. ${pluralize(missing, 'product')} from this order can’t be bought any more.`
        : `Added ${pluralize(added, 'item')} to your cart`,
    );
    if (added > 0) navigate('/cart');
  };

  const columns: Column<Order>[] = [
    { key: 'number', header: 'Order', cell: (o) => <Link to={`/orders/${o.id}`}>#{o.number}</Link> },
    { key: 'placed', header: 'Placed', cell: (o) => formatDate(o.placedAt) },
    { key: 'items', header: 'Items', align: 'end', cell: (o) => o.lines.reduce((n, l) => n + l.quantity, 0) },
    { key: 'total', header: 'Total', align: 'end', cell: (o) => formatPrice(toDollars(o.total)) },
    { key: 'status', header: 'Status', cell: (o) => STATUS_LABELS[o.status] },
    {
      key: 'returns',
      header: 'Return by',
      cell: (o) =>
        o.status === 'cancelled' ? (
          '—'
        ) : (
          <>
            {returnBy(o)}
            {daysBetween(o.placedAt, now()) < RETURN_WINDOW_DAYS && (
              <>
                {' '}
                <Link to="/returns" aria-label={`Return items from order #${o.number}`}>
                  Return
                </Link>
              </>
            )}
          </>
        ),
    },
    {
      key: 'actions',
      header: 'Actions',
      cell: (o) => (
        <Button size="sm" aria-label={`Buy order ${o.number} again`} onClick={() => void buyAgain(o)}>
          Buy again
        </Button>
      ),
    },
  ];

  return (
    <div className="order-history">
      <h1>Your orders</h1>
      <Table caption="Orders placed on this device" columns={columns} rows={state.data} rowKey={(o) => o.id} />
    </div>
  );
}
