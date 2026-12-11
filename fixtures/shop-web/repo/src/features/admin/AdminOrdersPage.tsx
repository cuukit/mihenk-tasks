import { useId, useMemo, useState } from 'react';
import { useApi } from '../../api/client';
import type { Order, OrderStatus } from '../../api/types';
import { Button } from '../../components/Button';
import { ErrorMessage } from '../../components/ErrorMessage';
import { Modal } from '../../components/Modal';
import { Spinner } from '../../components/Spinner';
import { Table, type Column } from '../../components/Table';
import { useToast } from '../../components/Toast';
import { useAsync } from '../../hooks/useAsync';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { formatDateTime } from '../../utils/dates';
import { downloadText } from '../../utils/download';
import { formatMoney } from '../../utils/money';
import { AdminNav } from './AdminNav';
import { ordersToCsv } from './ordersCsv';
import './admin.css';

type StatusFilter = OrderStatus | 'all';

const STATUS_OPTIONS: Array<{ value: StatusFilter; label: string }> = [
  { value: 'all', label: 'All statuses' },
  { value: 'placed', label: 'Placed' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

const statusLabel = (status: OrderStatus) => STATUS_OPTIONS.find((o) => o.value === status)?.label ?? status;

/** The one step an admin can take from each status, if any. */
const NEXT_STEP: Partial<Record<OrderStatus, { status: OrderStatus; verb: string }>> = {
  placed: { status: 'shipped', verb: 'shipped' },
  shipped: { status: 'delivered', verb: 'delivered' },
};

export function AdminOrdersPage() {
  const api = useApi();
  const toast = useToast();
  const filterId = useId();
  const [state, setOrders] = useAsync(() => api.listOrders(), [api]);
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [exporting, setExporting] = useState(false);
  useDocumentTitle('Manage orders');

  const visible = useMemo(
    () => (state.status === 'success' ? state.data.filter((o) => filter === 'all' || o.status === filter) : []),
    [state, filter],
  );

  if (state.status === 'loading') return <Spinner label="Loading orders…" />;
  if (state.status === 'error') return <ErrorMessage error={state.error} />;

  const advance = async (order: Order, status: OrderStatus) => {
    try {
      const updated = await api.updateOrderStatus(order.id, status);
      setOrders((list) => list.map((o) => (o.id === updated.id ? updated : o)));
      toast.show(`Order #${order.number} is ${statusLabel(status).toLowerCase()}`);
    } catch (error) {
      toast.show(error instanceof Error ? error.message : 'Could not update the order', 'error');
    }
  };

  const columns: Column<Order>[] = [
    { key: 'number', header: 'Order', cell: (o) => `#${o.number}` },
    { key: 'placed', header: 'Placed', cell: (o) => formatDateTime(o.placedAt) },
    { key: 'customer', header: 'Customer', cell: (o) => o.customer.fullName },
    { key: 'items', header: 'Items', align: 'end', cell: (o) => o.lines.reduce((n, l) => n + l.quantity, 0) },
    { key: 'total', header: 'Total', align: 'end', cell: (o) => formatMoney(o.total) },
    { key: 'status', header: 'Status', cell: (o) => statusLabel(o.status) },
    {
      key: 'actions',
      header: 'Actions',
      cell: (o) => {
        const step = NEXT_STEP[o.status];
        return step ? (
          <Button size="sm" aria-label={`Mark #${o.number} ${step.verb}`} onClick={() => void advance(o, step.status)}>
            Mark {step.verb}
          </Button>
        ) : null;
      },
    },
  ];

  const csv = exporting ? ordersToCsv(visible) : '';

  return (
    <div className="admin-page">
      <h1>Manage orders</h1>
      <AdminNav />
      <div className="admin-toolbar">
        <div className="product-filters__field">
          <label htmlFor={filterId}>Status</label>
          <select id={filterId} value={filter} onChange={(event) => setFilter(event.target.value as StatusFilter)}>
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <Button onClick={() => setExporting(true)} disabled={visible.length === 0}>
          Export CSV
        </Button>
      </div>
      <Table caption="All orders" columns={columns} rows={visible} rowKey={(o) => o.id} emptyMessage="No orders match." />
      <Modal
        open={exporting}
        title="Export orders"
        onClose={() => setExporting(false)}
        actions={
          <>
            <Button onClick={() => setExporting(false)}>Close</Button>
            <Button variant="primary" onClick={() => downloadText('orders.csv', csv)}>
              Download
            </Button>
          </>
        }
      >
        <div className="admin-export">
          <label htmlFor={`${filterId}-csv`}>CSV</label>
          <textarea id={`${filterId}-csv`} readOnly rows={8} value={csv} />
        </div>
      </Modal>
    </div>
  );
}
