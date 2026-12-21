export function isValidPhone(value: unknown): value is string {
  return typeof value === "string" && (/^[0-9]{10,20}$/.test(value) || /^\+[1-9][0-9]{6,19}$/.test(value));
}

export const isTenDigitPhone = isValidPhone;
