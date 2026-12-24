import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';
import { useClock } from '../../app/ClockContext';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { SAVED_STORAGE_KEY, toSavedItem, type Saveable, type SavedItem } from './savedItems';

interface SavedItemsValue {
  items: SavedItem[];
  isSaved: (productId: string) => boolean;
  save: (item: Saveable) => void;
  remove: (productId: string) => void;
}

const SavedItemsContext = createContext<SavedItemsValue | null>(null);

export function SavedItemsProvider({ children }: { children: ReactNode }) {
  const now = useClock();
  const [items, setItems] = useLocalStorage<SavedItem[]>(SAVED_STORAGE_KEY, []);

  const save = useCallback(
    (item: Saveable) =>
      setItems((current) =>
        current.some((s) => s.productId === item.productId) ? current : [toSavedItem(item, now()), ...current],
      ),
    [setItems, now],
  );
  const remove = useCallback(
    (productId: string) => setItems((current) => current.filter((s) => s.productId !== productId)),
    [setItems],
  );

  const value = useMemo(
    () => ({ items, isSaved: (id: string) => items.some((s) => s.productId === id), save, remove }),
    [items, save, remove],
  );
  return <SavedItemsContext.Provider value={value}>{children}</SavedItemsContext.Provider>;
}

export function useSavedItems(): SavedItemsValue {
  const value = useContext(SavedItemsContext);
  if (!value) throw new Error('useSavedItems must be used inside <SavedItemsProvider>');
  return value;
}
