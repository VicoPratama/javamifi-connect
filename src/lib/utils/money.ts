/** Money math runs on integer cents to avoid floating point drift. */
export const toCents = (value: number) => Math.round(value * 100);
export const fromCents = (cents: number) => cents / 100;

export function totals(lines: { unitPrice: number; quantity: number }[], percentOff = 0) {
  const subtotal = lines.reduce((sum, l) => sum + toCents(l.unitPrice) * l.quantity, 0);
  const discount = Math.round((subtotal * percentOff) / 100);
  return { subtotal: fromCents(subtotal), discount: fromCents(discount), total: fromCents(subtotal - discount) };
}

export const toIdr = (usd: number, rate: number) => Math.round(usd * rate);
