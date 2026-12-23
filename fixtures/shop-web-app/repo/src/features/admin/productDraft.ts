import type { Product, ProductPatch } from '../../api/types';
import { centsToInput, parseMoneyInput } from '../../utils/money';

/** What the inline editor holds while a row is being edited: raw input strings. */
export interface ProductDraft {
  id: string;
  name: string;
  price: string;
  stock: string;
}

export function toDraft(product: Product): ProductDraft {
  return { id: product.id, name: product.name, price: centsToInput(product.price), stock: String(product.stock) };
}

export type DraftResult = { ok: true; patch: ProductPatch } | { ok: false; message: string };

export function draftToPatch(draft: ProductDraft): DraftResult {
  const name = draft.name.trim();
  if (name === '') return { ok: false, message: 'Name can’t be empty' };
  const price = parseMoneyInput(draft.price);
  if (price === null) return { ok: false, message: 'Enter a price like 12.99' };
  const stock = Number(draft.stock);
  if (draft.stock.trim() === '' || !Number.isInteger(stock) || stock < 0) {
    return { ok: false, message: 'Stock must be a whole number' };
  }
  return { ok: true, patch: { name, price, stock } };
}
