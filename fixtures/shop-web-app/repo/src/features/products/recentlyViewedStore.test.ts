import { describe, expect, it } from 'vitest';
import { pushRecentlyViewed } from './recentlyViewedStore';

describe('pushRecentlyViewed', () => {
  it('puts the latest first and drops repeats', () => {
    expect(pushRecentlyViewed(['a', 'b', 'c'], 'b')).toEqual(['b', 'a', 'c']);
  });

  it('keeps only the most recent few', () => {
    expect(pushRecentlyViewed(['a', 'b', 'c'], 'd', 3)).toEqual(['d', 'a', 'b']);
  });
});
