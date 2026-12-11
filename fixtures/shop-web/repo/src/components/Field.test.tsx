import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Field } from './Field';

describe('Field', () => {
  it('ties the label, hint and error to the control', () => {
    render(
      <Field label="Email" hint="We send the receipt here" error="Enter a valid email address">
        {(control) => <input {...control} />}
      </Field>,
    );

    const input = screen.getByLabelText('Email');
    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription('We send the receipt here Enter a valid email address');
  });

  it('is valid without an error', () => {
    render(<Field label="City">{(control) => <input {...control} />}</Field>);
    expect(screen.getByLabelText('City')).toBeValid();
  });
});
