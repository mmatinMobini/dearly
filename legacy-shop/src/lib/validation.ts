import type { CheckoutErrors, CheckoutFields } from './types';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const POSTAL_PATTERN = /^[A-Za-z0-9][A-Za-z0-9 -]{1,9}$/;

export function digitsOnly(value: string): string {
  return value.replace(/\D+/g, '');
}

export function formatCardNumber(value: string): string {
  const digits = digitsOnly(value).slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

export function formatExpiry(value: string): string {
  const digits = digitsOnly(value).slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

/** Standard Luhn checksum. 4242 4242 4242 4242 passes. */
export function luhnValid(cardNumber: string): boolean {
  const digits = digitsOnly(cardNumber);
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let double = false;
  for (let index = digits.length - 1; index >= 0; index -= 1) {
    let digit = Number(digits[index]);
    if (double) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    double = !double;
  }
  return sum % 10 === 0;
}

/** Expiry is valid when it is a real month and not in the past. */
export function expiryValid(value: string, now: Date = new Date()): boolean {
  const match = /^(\d{2})\s*\/\s*(\d{2})$/.exec(value.trim());
  if (!match) return false;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return false;
  const lastDayOfExpiryMonth = new Date(year, month, 0, 23, 59, 59);
  return lastDayOfExpiryMonth.getTime() >= now.getTime();
}

export function validateCheckout(fields: CheckoutFields, now: Date = new Date()): CheckoutErrors {
  const errors: CheckoutErrors = {};

  if (!fields.email.trim()) {
    errors.email = 'Enter your email address so we can send the demo receipt.';
  } else if (!EMAIL_PATTERN.test(fields.email.trim())) {
    errors.email = 'That email doesn’t look right. Check for a typo, like name@example.com.';
  }

  if (!fields.firstName.trim()) errors.firstName = 'Enter your first name.';
  if (!fields.lastName.trim()) errors.lastName = 'Enter your last name.';
  if (fields.address.trim().length < 4) errors.address = 'Enter your street address and number.';
  if (!fields.city.trim()) errors.city = 'Enter your city.';
  if (!fields.country.trim()) errors.country = 'Choose a country.';

  if (!fields.postalCode.trim()) {
    errors.postalCode = 'Enter your postal code.';
  } else if (!POSTAL_PATTERN.test(fields.postalCode.trim())) {
    errors.postalCode = 'Use 3–10 letters or numbers, with optional spaces or dashes.';
  }

  if (!fields.cardName.trim()) errors.cardName = 'Enter the name shown on the card.';

  const digits = digitsOnly(fields.cardNumber);
  if (!digits) {
    errors.cardNumber = 'Enter the demo card number: 4242 4242 4242 4242.';
  } else if (digits.length !== 16 || !luhnValid(digits)) {
    errors.cardNumber = 'That card number isn’t valid. Use the demo number 4242 4242 4242 4242.';
  }

  if (!fields.cardExpiry.trim()) {
    errors.cardExpiry = 'Enter an expiry date as MM/YY.';
  } else if (!expiryValid(fields.cardExpiry, now)) {
    errors.cardExpiry = 'Use a real month and a date that hasn’t passed (MM/YY).';
  }

  const cvc = digitsOnly(fields.cardCvc);
  if (cvc.length < 3 || cvc.length > 4) errors.cardCvc = 'CVC should be 3 or 4 digits.';

  return errors;
}

export const EMPTY_CHECKOUT_FIELDS: CheckoutFields = {
  email: '',
  firstName: '',
  lastName: '',
  address: '',
  city: '',
  postalCode: '',
  country: 'United States',
  delivery: 'standard',
  cardName: '',
  cardNumber: '',
  cardExpiry: '',
  cardCvc: '',
};

export function createOrderNumber(now: Date = new Date()): string {
  const stamp = now.getTime().toString(36).toUpperCase().slice(-6);
  return `MORPH-${stamp}`;
}
