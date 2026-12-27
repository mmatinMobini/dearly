import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Field } from '@/shared/ui/field';
import { Input } from '@/shared/ui/input';

describe('Field', () => {
  it('wires a single control to its label, hint, and error', () => {
    render(
      <Field id="email" label="Email" hint="We never share it." error="Enter a valid email.">
        <Input type="email" />
      </Field>,
    );

    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('id', 'email');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-describedby', 'email-error email-hint');
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid email.');
    expect(screen.getByText('We never share it.')).toHaveAttribute('id', 'email-hint');
  });

  it('supports extra sibling elements such as a datalist without crashing', () => {
    const { container } = render(
      <Field id="relationship" label="Relationship">
        <Input list="relationship-suggestions" />
        <datalist id="relationship-suggestions">
          <option value="Partner" />
          <option value="Best friend" />
        </datalist>
      </Field>,
    );

    const input = screen.getByLabelText('Relationship');
    expect(input).toHaveAttribute('id', 'relationship');
    expect(input).toHaveAttribute('list', 'relationship-suggestions');
    expect(input).not.toHaveAttribute('aria-invalid');
    const options = Array.from(container.querySelectorAll('#relationship-suggestions option'));
    expect(options.map((option) => option.getAttribute('value'))).toEqual(['Partner', 'Best friend']);
  });
});
