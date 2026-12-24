import { useCallback, useId, useState } from 'react';
import { useApi } from '../../api/client';
import type { Product } from '../../api/types';
import { Button } from '../../components/Button';
import { ErrorMessage } from '../../components/ErrorMessage';
import { Modal } from '../../components/Modal';
import { Spinner } from '../../components/Spinner';
import { Table, type Column } from '../../components/Table';
import { useToast } from '../../components/Toast';
import { useAsync } from '../../hooks/useAsync';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import { formatDate } from '../../utils/dates';
import { formatMoney } from '../../utils/money';
import { stockLevel } from '../../utils/stock';
import { AdminNav } from './AdminNav';
import { draftToPatch, toDraft, type ProductDraft } from './productDraft';
import { StockImport } from './StockImport';
import './admin.css';

export function AdminProductsPage() {
  const api = useApi();
  const toast = useToast();
  const [state, setProducts] = useAsync(() => api.listAllProducts(), [api]);
  const [draft, setDraft] = useState<ProductDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [hiding, setHiding] = useState<Product | null>(null);
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const lowStockId = useId();
  useDocumentTitle('Manage products');

  const replace = useCallback(
    (updated: Product) => setProducts((list) => list.map((p) => (p.id === updated.id ? updated : p))),
    [setProducts],
  );

  const replaceMany = useCallback(
    (updated: Product[]) =>
      setProducts((list) => list.map((p) => updated.find((u) => u.id === p.id) ?? p)),
    [setProducts],
  );

  const save = async () => {
    if (!draft) return;
    const result = draftToPatch(draft);
    if (!result.ok) {
      toast.show(result.message, 'error');
      return;
    }
    setSaving(true);
    try {
      replace(await api.updateProduct(draft.id, result.patch));
      toast.show(`Saved ${result.patch.name}`);
      setDraft(null);
    } catch (error) {
      toast.show(error instanceof Error ? error.message : 'Could not save', 'error');
    } finally {
      setSaving(false);
    }
  };

  const setActive = async (product: Product, active: boolean) => {
    try {
      replace(await api.updateProduct(product.id, { active }));
      toast.show(active ? `${product.name} is visible again` : `${product.name} is hidden`);
    } catch (error) {
      toast.show(error instanceof Error ? error.message : 'Could not save', 'error');
    }
  };

  const closeHideDialog = useCallback(() => setHiding(null), []);

  if (state.status === 'loading') return <Spinner label="Loading products…" />;
  if (state.status === 'error') return <ErrorMessage error={state.error} />;

  const editing = (product: Product) => draft?.id === product.id;
  const field = (name: keyof Omit<ProductDraft, 'id'>, label: string, inputMode?: 'decimal' | 'numeric') =>
    draft && (
      <input
        aria-label={label}
        inputMode={inputMode}
        value={draft[name]}
        onChange={(event) => setDraft({ ...draft, [name]: event.target.value })}
        onKeyDown={(event) => {
          if (event.key === 'Enter') void save();
          if (event.key === 'Escape') setDraft(null);
        }}
      />
    );

  const columns: Column<Product>[] = [
    { key: 'name', header: 'Name', cell: (p) => (editing(p) ? field('name', 'Name') : p.name) },
    { key: 'category', header: 'Category', cell: (p) => p.category.charAt(0).toUpperCase() + p.category.slice(1) },
    {
      key: 'price',
      header: 'Price',
      align: 'end',
      cell: (p) => (editing(p) ? field('price', 'Price', 'decimal') : formatMoney(p.price)),
    },
    {
      key: 'stock',
      header: 'Stock',
      align: 'end',
      cell: (p) => (editing(p) ? field('stock', 'Stock', 'numeric') : p.stock),
    },
    { key: 'status', header: 'Status', cell: (p) => (p.active ? 'Active' : 'Hidden') },
    { key: 'updated', header: 'Updated', cell: (p) => formatDate(p.updatedAt) },
    {
      key: 'actions',
      header: 'Actions',
      cell: (p) =>
        editing(p) ? (
          <span className="admin-actions">
            <Button size="sm" variant="primary" disabled={saving} onClick={() => void save()}>
              Save
            </Button>
            <Button size="sm" onClick={() => setDraft(null)}>
              Cancel
            </Button>
          </span>
        ) : (
          <span className="admin-actions">
            <Button size="sm" aria-label={`Edit ${p.name}`} disabled={draft !== null} onClick={() => setDraft(toDraft(p))}>
              Edit
            </Button>
            {p.active ? (
              <Button size="sm" variant="link" aria-label={`Hide ${p.name}`} onClick={() => setHiding(p)}>
                Hide
              </Button>
            ) : (
              <Button size="sm" variant="link" aria-label={`Show ${p.name}`} onClick={() => void setActive(p, true)}>
                Show
              </Button>
            )}
          </span>
        ),
    },
  ];

  return (
    <div className="admin-page">
      <h1>Manage products</h1>
      <AdminNav />
      <p className="admin-filter">
        <input
          id={lowStockId}
          type="checkbox"
          checked={lowStockOnly}
          onChange={(event) => setLowStockOnly(event.target.checked)}
        />
        <label htmlFor={lowStockId}>Low stock only</label>
        <StockImport onImported={replaceMany} />
      </p>
      <Table
        caption="All products"
        columns={columns}
        rows={lowStockOnly ? state.data.filter((p) => stockLevel(p.stock) !== 'in') : state.data}
        rowKey={(p) => p.id}
        emptyMessage={lowStockOnly ? 'Nothing is running low.' : 'No products yet.'}
      />
      <Modal
        open={hiding !== null}
        title={hiding ? `Hide ${hiding.name}?` : ''}
        onClose={closeHideDialog}
        actions={
          <>
            <Button onClick={closeHideDialog}>Cancel</Button>
            <Button
              variant="danger"
              onClick={() => {
                if (hiding) void setActive(hiding, false);
                setHiding(null);
              }}
            >
              Hide product
            </Button>
          </>
        }
      >
        <p>It will no longer appear in the storefront. You can show it again at any time.</p>
      </Modal>
    </div>
  );
}
