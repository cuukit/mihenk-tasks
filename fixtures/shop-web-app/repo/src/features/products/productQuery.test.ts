import { describe, expect, it } from 'vitest';
import { makeProduct, testCategories } from '../../test/factories';
import { filterProducts, sortProducts } from './productQuery';

const products = [
  makeProduct({ name: 'Crème Brûlée Torch', category: 'kitchen', price: 3000, rating: 4.1, featuredRank: 2 }),
  makeProduct({ name: 'Tent', category: 'outdoor', price: 19900, rating: 4.8, featuredRank: 1 }),
  makeProduct({ name: 'Apron', category: 'textiles', price: 2500, rating: 4.1, featuredRank: 3 }),
];

const names = (list: typeof products) => list.map((p) => p.name);

describe('filterProducts', () => {
  it('matches names without accents or case', () => {
    expect(names(filterProducts(products, { search: 'creme', category: 'all' }))).toEqual(['Crème Brûlée Torch']);
  });

  it('matches the category name', () => {
    expect(names(filterProducts(products, { search: 'outdo', category: 'all' }, testCategories))).toEqual(['Tent']);
  });

  it('narrows by category', () => {
    expect(names(filterProducts(products, { search: '', category: 'textiles' }))).toEqual(['Apron']);
  });
});

describe('sortProducts', () => {
  it('sorts by featured rank, price and name', () => {
    expect(names(sortProducts(products, 'featured'))).toEqual(['Tent', 'Crème Brûlée Torch', 'Apron']);
    expect(names(sortProducts(products, 'price-asc'))).toEqual(['Apron', 'Crème Brûlée Torch', 'Tent']);
    expect(names(sortProducts(products, 'price-desc'))).toEqual(['Tent', 'Crème Brûlée Torch', 'Apron']);
    expect(names(sortProducts(products, 'name'))).toEqual(['Apron', 'Crème Brûlée Torch', 'Tent']);
  });

  it('breaks rating ties by name', () => {
    expect(names(sortProducts(products, 'rating'))).toEqual(['Tent', 'Apron', 'Crème Brûlée Torch']);
  });

  it('does not mutate its input', () => {
    const before = names(products);
    sortProducts(products, 'name');
    expect(names(products)).toEqual(before);
  });
});
