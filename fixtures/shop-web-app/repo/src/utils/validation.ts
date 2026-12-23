// Deliberately loose: the API does the real check and sends a confirmation mail.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isEmail(value: string): boolean {
  return EMAIL.test(value.trim());
}

const POSTAL_CODES: Record<string, RegExp> = {
  US: /^\d{5}(-\d{4})?$/,
  DE: /^\d{5}$/,
  GB: /^[A-Z]{1,2}\d[A-Z\d]? ?\d[A-Z]{2}$/i,
  NL: /^\d{4} ?[A-Z]{2}$/i,
};

/** Countries without a pattern here accept any non-empty postal code. */
export function isPostalCode(value: string, country: string): boolean {
  const trimmed = value.trim();
  if (trimmed === '') return false;
  const pattern = POSTAL_CODES[country];
  return pattern ? pattern.test(trimmed) : true;
}

export function isBlank(value: string | null | undefined): boolean {
  return value == null || value.trim() === '';
}
