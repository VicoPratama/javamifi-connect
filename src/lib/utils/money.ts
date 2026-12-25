/** Prices are whole rupiah, so every step stays an integer. */
export function totals(lines: { unitPrice: number; quantity: number }[], percentOff = 0) {
  const subtotal = lines.reduce((sum, l) => sum + Math.round(l.unitPrice) * l.quantity, 0);
  const discount = Math.round((subtotal * percentOff) / 100);
  return { subtotal, discount, total: subtotal - discount };
}
