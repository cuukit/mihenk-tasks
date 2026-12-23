import type { Category, CategoryId, Product } from '../../api/types';
import { normalizeForSearch } from '../../utils/strings';

export type SortKey = 'featured' | 'price-asc' | 'price-desc' | 'name' | 'rating';

export const SORT_OPTIONS: Array<{ value: SortKey; label: string }> = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'name', label: 'Name' },
  { value: 'rating', label: 'Top rated' },
];

export interface ProductQuery {
  search: string;
  category: CategoryId | 'all';
  sort: SortKey;
}

export const defaultQuery: ProductQuery = { search: '', category: 'all', sort: 'featured' };

/** Matches the search text against the product name and its category's name. */
export function filterProducts(products: Product[], query: Pick<ProductQuery, 'search' | 'category'>, categories: Category[] = []) {
  const needle = normalizeForSearch(query.search);
  const categoryName = (id: CategoryId) => categories.find((c) => c.id === id)?.name ?? id;
  return products.filter((product) => {
    if (query.category !== 'all' && product.category !== query.category) return false;
    if (needle === '') return true;
    return (
      normalizeForSearch(product.name).includes(needle) ||
      normalizeForSearch(categoryName(product.category)).includes(needle)
    );
  });
}

const comparators: Record<SortKey, (a: Product, b: Product) => number> = {
  featured: (a, b) => a.featuredRank - b.featuredRank,
  'price-asc': (a, b) => a.price - b.price,
  'price-desc': (a, b) => b.price - a.price,
  name: (a, b) => a.name.localeCompare(b.name),
  // Ties broken by name so the order does not jump between renders.
  rating: (a, b) => b.rating - a.rating || a.name.localeCompare(b.name),
};

export function sortProducts(products: Product[], sort: SortKey): Product[] {
  return [...products].sort(comparators[sort]);
}
