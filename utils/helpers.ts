/** Small, dependency-free helpers shared by page objects and tests. */

/** "$29.99" -> 29.99 */
export function parsePrice(text: string): number {
  const match = text.match(/\$\s*([\d,]+(?:\.\d{1,2})?)/);
  if (!match) throw new Error(`No price found in "${text}"`);
  return Number(match[1].replace(/,/g, ''));
}

/** Round to 2 decimals without floating-point surprises. */
export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Format a number as the shop displays it: 29.99 -> "$29.99". */
export function formatPrice(value: number): string {
  return `$${value.toFixed(2)}`;
}

export function sum(values: number[]): number {
  return round2(values.reduce((total, v) => total + v, 0));
}
