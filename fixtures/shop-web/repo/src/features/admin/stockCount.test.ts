import { describe, expect, it } from 'vitest';
import { parseStockCount } from './stockCount';

describe('parseStockCount', () => {
  it('reads one product per line and skips blank lines', () => {
    expect(parseStockCount('p-110, 40\n\n p-101,0 \n')).toEqual({
      ok: true,
      counts: [
        { productId: 'p-110', stock: 40 },
        { productId: 'p-101', stock: 0 },
      ],
    });
  });

  it('names the first line it cannot read', () => {
    expect(parseStockCount('p-110, 40\np-101, lots')).toEqual({
      ok: false,
      message: 'Line 2: write a product code and a whole number, like "p-110, 40"',
    });
    expect(parseStockCount('   ')).toEqual({ ok: false, message: 'Paste at least one line' });
  });
});
