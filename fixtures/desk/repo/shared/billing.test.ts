import { describe, expect, it } from 'vitest';
import { billableMinutes, formatHours } from './billing.ts';

describe('billableMinutes', () => {
  it('rounds every entry up to the next quarter hour', () => {
    expect(billableMinutes([{ minutes: 10 }])).toBe(15);
    expect(billableMinutes([{ minutes: 15 }])).toBe(15);
    expect(billableMinutes([{ minutes: 16 }])).toBe(30);
  });

  it('rounds entries one by one, not their sum', () => {
    expect(billableMinutes([{ minutes: 5 }, { minutes: 5 }, { minutes: 5 }])).toBe(45);
  });

  it('bills nothing for no entries', () => {
    expect(billableMinutes([])).toBe(0);
  });
});

describe('formatHours', () => {
  it('shows hours with two decimals', () => {
    expect(formatHours(90)).toBe('1.50');
    expect(formatHours(0)).toBe('0.00');
    expect(formatHours(20)).toBe('0.33');
  });
});
