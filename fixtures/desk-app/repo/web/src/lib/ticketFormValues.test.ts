import { describe, expect, it } from 'vitest';
import { emptyFormValues, parseLabels, toTicketInput } from './ticketFormValues.ts';

describe('ticket form values', () => {
  it('splits labels on commas and drops blanks', () => {
    expect(parseLabels(' vpn, , network ,')).toEqual(['vpn', 'network']);
  });

  it('turns form values into an input', () => {
    expect(toTicketInput({ ...emptyFormValues(), title: 'T', labels: 'a, b' })).toMatchObject({
      title: 'T',
      priority: 'normal',
      labels: ['a', 'b'],
    });
  });
});
