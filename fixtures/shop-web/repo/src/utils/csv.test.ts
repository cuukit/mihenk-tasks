import { describe, expect, it } from 'vitest';
import { csvField, toCsv } from './csv';

describe('csv', () => {
  it('quotes only when it has to', () => {
    expect(csvField('Ada')).toBe('Ada');
    expect(csvField('Lovelace, Ada')).toBe('"Lovelace, Ada"');
    expect(csvField('The "Analytical" Engine')).toBe('"The ""Analytical"" Engine"');
    expect(csvField(12)).toBe('12');
  });

  it('joins rows with line breaks', () => {
    expect(toCsv([['a', 'b'], [1, 2]])).toBe('a,b\n1,2');
  });
});
