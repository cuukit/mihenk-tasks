import { describe, expect, it } from 'vitest';
import { emptyReview, validateReview } from './reviewValidation';

describe('validateReview', () => {
  it('asks for a name, a rating and a real review', () => {
    expect(validateReview(emptyReview)).toEqual({
      author: 'Enter your name',
      rating: 'Choose a rating',
      body: 'Write at least 20 characters',
    });
  });

  it('accepts a review without a title', () => {
    expect(validateReview({ author: 'Ada', rating: '4', title: '', body: 'Sturdy and well made, would buy again.' })).toEqual(
      {},
    );
  });
});
