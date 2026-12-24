/** At or below this many units a product counts as running low. */
export const LOW_STOCK_LEVEL = 5;

export type StockLevel = 'out' | 'low' | 'in';

export function stockLevel(stock: number): StockLevel {
  if (stock <= 0) return 'out';
  if (stock <= LOW_STOCK_LEVEL) return 'low';
  return 'in';
}

/** The short label shown on cards and cart lines; null when there is nothing worth saying. */
export function stockBadge(stock: number): string | null {
  switch (stockLevel(stock)) {
    case 'out':
      return 'Out of stock';
    case 'low':
      return `Only ${stock} left`;
    default:
      return null;
  }
}
