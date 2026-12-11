import type { StockCount } from '../../api/types';

export type StockCountResult = { ok: true; counts: StockCount[] } | { ok: false; message: string };

/** Reads the warehouse's count sheet: one "product code, count" pair per line; blank lines are skipped. */
export function parseStockCount(text: string): StockCountResult {
  const counts: StockCount[] = [];
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line === '') continue;
    const [code, count, ...rest] = line.split(',').map((part) => part.trim());
    const stock = Number(count);
    if (!code || count === undefined || rest.length > 0 || count === '' || !Number.isInteger(stock) || stock < 0) {
      return { ok: false, message: `Line ${i + 1}: write a product code and a whole number, like "p-110, 40"` };
    }
    counts.push({ productId: code, stock });
  }
  if (counts.length === 0) return { ok: false, message: 'Paste at least one line' };
  return { ok: true, counts };
}
