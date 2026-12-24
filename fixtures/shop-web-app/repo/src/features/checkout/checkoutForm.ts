import type { Customer } from '../../api/types';
import { isBlank, isEmail, isPostalCode } from '../../utils/validation';

export type CheckoutValues = Customer;
export type CheckoutErrors = Partial<Record<keyof CheckoutValues, string>>;

export const COUNTRIES = [
  { code: 'US', name: 'United States' },
  { code: 'DE', name: 'Germany' },
  { code: 'GB', name: 'United Kingdom' },
  { code: 'NL', name: 'Netherlands' },
] as const;

export const emptyCheckout: CheckoutValues = {
  fullName: '',
  email: '',
  address: '',
  city: '',
  postalCode: '',
  country: 'US',
};

/** Field order matters: the first invalid field gets focus after a failed submit. */
export const FIELD_ORDER: Array<keyof CheckoutValues> = ['fullName', 'email', 'address', 'city', 'postalCode', 'country'];

export function validateCheckout(values: CheckoutValues): CheckoutErrors {
  const errors: CheckoutErrors = {};
  if (isBlank(values.fullName)) errors.fullName = 'Enter your full name';
  if (!isEmail(values.email)) errors.email = 'Enter a valid email address';
  if (isBlank(values.address)) errors.address = 'Enter your street address';
  if (isBlank(values.city)) errors.city = 'Enter your city';
  if (!isPostalCode(values.postalCode, values.country)) errors.postalCode = 'Enter a valid postal code';
  return errors;
}
