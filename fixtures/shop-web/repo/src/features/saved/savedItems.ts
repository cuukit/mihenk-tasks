import { toDollars } from '../../utils/legacyFormat';

/** One entry in the "Saved for later" list, as stored on the device. */
export interface SavedItem {
  productId: string;
  name: string;
  /** Price in dollars when it was saved; compared with today's price. */
  price: number;
  /** ISO 8601 timestamp. */
  savedAt: string;
}

export const SAVED_STORAGE_KEY = 'shop-web:saved:v1';

/** What callers hand in: the API's shape, price in cents. */
export interface Saveable {
  productId: string;
  name: string;
  price: number;
}

export function toSavedItem(item: Saveable, savedAt: Date): SavedItem {
  return { productId: item.productId, name: item.name, price: toDollars(item.price), savedAt: savedAt.toISOString() };
}

/** The saved price and today's, in dollars, when the price went down since saving. */
export function priceDrop(saved: SavedItem, currentCents: number): { was: number; now: number } | null {
  const now = toDollars(currentCents);
  return now < saved.price ? { was: saved.price, now } : null;
}

/** Total of the list at today's prices; items no longer sold count at their saved price. */
export function savedTotal(items: SavedItem[], currentCents: (productId: string) => number | undefined): number {
  return items.reduce((sum, item) => {
    const current = currentCents(item.productId);
    return sum + (current === undefined ? item.price : toDollars(current));
  }, 0);
}
