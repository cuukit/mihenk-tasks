import { string } from './schema.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const customerSchema = {
  name: string({ max: 100 }),
  email: string({ max: 254, pattern: EMAIL_PATTERN, message: 'must be an email address' }),
};
