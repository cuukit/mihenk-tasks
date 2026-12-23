import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FormField } from './FormField.tsx';

describe('FormField', () => {
  it('links the hint and the error to the control', () => {
    render(
      <FormField label="Title" hint="Short and specific" error="Title is required.">
        {(control) => <input {...control} />}
      </FormField>,
    );
    const input = screen.getByLabelText('Title');
    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription('Short and specific Title is required.');
  });

  it('leaves a valid control alone', () => {
    render(<FormField label="Title">{(control) => <input {...control} />}</FormField>);
    expect(screen.getByLabelText('Title')).toBeValid();
  });
});
