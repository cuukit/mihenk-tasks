import { useCallback } from 'react';
import { useLocalStorage } from '../../hooks/useLocalStorage';

export const RECENTLY_VIEWED_KEY = 'shop-web:recently-viewed:v1';
export const RECENTLY_VIEWED_LIMIT = 6;

/** Product ids the visitor opened, newest first, without repeats. */
export function pushRecentlyViewed(ids: string[], productId: string, limit = RECENTLY_VIEWED_LIMIT): string[] {
  return [productId, ...ids.filter((id) => id !== productId)].slice(0, limit);
}

export function useRecentlyViewed() {
  const [ids, setIds] = useLocalStorage<string[]>(RECENTLY_VIEWED_KEY, []);
  const record = useCallback((productId: string) => setIds((current) => pushRecentlyViewed(current, productId)), [setIds]);
  return [ids, record] as const;
}
