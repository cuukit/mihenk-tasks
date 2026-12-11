import { useId } from 'react';
import type { Category } from '../../api/types';
import { SORT_OPTIONS, type ProductQuery } from './productQuery';

interface ProductFiltersProps {
  query: ProductQuery;
  categories: Category[];
  onChange: (query: ProductQuery) => void;
}

export function ProductFilters({ query, categories, onChange }: ProductFiltersProps) {
  const id = useId();
  return (
    <div className="product-filters" role="search">
      <div className="product-filters__field">
        <label htmlFor={`${id}-search`}>Search products</label>
        <input
          id={`${id}-search`}
          type="search"
          value={query.search}
          placeholder="Mug, notebook…"
          onChange={(event) => onChange({ ...query, search: event.target.value })}
        />
      </div>
      <div className="product-filters__field">
        <label htmlFor={`${id}-category`}>Category</label>
        <select
          id={`${id}-category`}
          value={query.category}
          onChange={(event) => onChange({ ...query, category: event.target.value as ProductQuery['category'] })}
        >
          <option value="all">All categories</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>
      <div className="product-filters__field">
        <label htmlFor={`${id}-sort`}>Sort by</label>
        <select
          id={`${id}-sort`}
          value={query.sort}
          onChange={(event) => onChange({ ...query, sort: event.target.value as ProductQuery['sort'] })}
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
