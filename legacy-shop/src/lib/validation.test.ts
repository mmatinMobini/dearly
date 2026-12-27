import { describe, expect, it } from 'vitest';
import {
  EMPTY_CHECKOUT_FIELDS,
  createOrderNumber,
  digitsOnly,
  expiryValid,
  formatCardNumber,
  formatExpiry,
  luhnValid,
  validateCheckout,
} from './validation';
import type { CheckoutFields } from './types';

const validFields: CheckoutFields = {
  ...EMPTY_CHECKOUT_FIELDS,
  email: 'mira@example.com',
  firstName: 'Mira',
  lastName: 'Chen',
  address: '14 Sample Street',
  city: 'Portland',
  postalCode: '97205',
  cardName: 'Mira Chen',
  cardNumber: '4242 4242 4242 4242',
  cardExpiry: '12/30',
  cardCvc: '123',
};

describe('validation helpers', () => {
  it('formats and strips card inputs', () => {
    expect(digitsOnly('4242-4242 4242')).toBe('424242424242');
    expect(formatCardNumber('4242424242424242')).toBe('4242 4242 4242 4242');
    expect(formatCardNumber('42424242424242429999')).toBe('4242 4242 4242 4242');
    expect(formatExpiry('1230')).toBe('12/30');
    expect(formatExpiry('1')).toBe('1');
  });

  it('checks Luhn', () => {
    expect(luhnValid('4242 4242 4242 4242')).toBe(true);
    expect(luhnValid('4242 4242 4242 4241')).toBe(false);
    expect(luhnValid('1234')).toBe(false);
  });

  it('validates expiry months and rejects past dates', () => {
    const now = new Date(2026, 11, 26);
    expect(expiryValid('12/26', now)).toBe(true);
    expect(expiryValid('11/26', now)).toBe(false);
    expect(expiryValid('13/30', now)).toBe(false);
    expect(expiryValid('00/30', now)).toBe(false);
    expect(expiryValid('1230', now)).toBe(false);
  });
});

describe('validateCheckout', () => {
  it('accepts a complete valid form', () => {
    expect(validateCheckout(validFields, new Date(2026, 11, 26))).toEqual({});
  });

  it('reports clear errors for empty fields', () => {
    const errors = validateCheckout(EMPTY_CHECKOUT_FIELDS, new Date(2026, 11, 26));
    expect(Object.keys(errors).sort()).toEqual(
      ['address', 'cardCvc', 'cardExpiry', 'cardName', 'cardNumber', 'city', 'email', 'firstName', 'lastName', 'postalCode'].sort(),
    );
    expect(errors.email).toMatch(/email/i);
    expect(errors.cardNumber).toMatch(/4242/);
  });

  it('rejects a bad email, postal code, and expired card', () => {
    const errors = validateCheckout(
      { ...validFields, email: 'nope', postalCode: '!', cardExpiry: '01/20', cardCvc: '1' },
      new Date(2026, 11, 26),
    );
    expect(errors.email).toBeTruthy();
    expect(errors.postalCode).toBeTruthy();
    expect(errors.cardExpiry).toBeTruthy();
    expect(errors.cardCvc).toBeTruthy();
  });
});

describe('createOrderNumber', () => {
  it('creates a readable demo order number', () => {
    expect(createOrderNumber(new Date(1700000000000))).toMatch(/^MORPH-[0-9A-Z]+$/);
  });
});
