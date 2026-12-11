import { useCallback, useId, useState } from 'react';
import { useApi } from '../../api/client';
import type { Product } from '../../api/types';
import { Button } from '../../components/Button';
import { Modal } from '../../components/Modal';
import { useToast } from '../../components/Toast';
import { pluralize } from '../../utils/strings';
import { parseStockCount } from './stockCount';

/** The Monday stock count: the warehouse sends a sheet, someone pastes it here. */
export function StockImport({ onImported }: { onImported: (products: Product[]) => void }) {
  const api = useApi();
  const toast = useToast();
  const textId = useId();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  const submit = async () => {
    const result = parseStockCount(text);
    if (!result.ok) {
      toast.show(result.message, 'error');
      return;
    }
    setBusy(true);
    try {
      const updated = await api.importStock(result.counts);
      onImported(updated);
      toast.show(`Stock updated for ${pluralize(updated.length, 'product')}`);
      setText('');
      setOpen(false);
    } catch (error) {
      toast.show(error instanceof Error ? error.message : 'Could not import', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        Import stock count
      </Button>
      <Modal
        open={open}
        title="Import stock count"
        onClose={close}
        actions={
          <>
            <Button onClick={close}>Cancel</Button>
            <Button variant="primary" disabled={busy} onClick={() => void submit()}>
              Import
            </Button>
          </>
        }
      >
        <label htmlFor={textId}>Stock count</label>
        <textarea id={textId} rows={8} value={text} onChange={(event) => setText(event.target.value)} />
        <p className="muted">One product per line: product code, count. For example: p-110, 40</p>
      </Modal>
    </>
  );
}
