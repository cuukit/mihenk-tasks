import { useCallback } from 'react';
import { useLocalStorage } from '../../hooks/useLocalStorage';

export const RECENT_ORDERS_KEY = 'shop-web:orders:v1';
const MAX_REMEMBERED = 20;

/**
 * Ids of the orders placed from this device, newest first. There are no
 * customer accounts yet; this is what "Your orders" lists.
 */
export function useRecentOrders() {
  const [ids, setIds] = useLocalStorage<string[]>(RECENT_ORDERS_KEY, []);
  const remember = useCallback(
    (orderId: string) => setIds((current) => [orderId, ...current.filter((id) => id !== orderId)].slice(0, MAX_REMEMBERED)),
    [setIds],
  );
  return [ids, remember] as const;
}
