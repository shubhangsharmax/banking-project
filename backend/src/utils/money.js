import Decimal from 'decimal.js';

Decimal.set({ precision: 24, rounding: Decimal.ROUND_HALF_UP });

export const MAX_AMOUNT = new Decimal('99999999.99');
export const MIN_AMOUNT = new Decimal('0.01');

export function toDecimal(value) {
  return new Decimal(String(value));
}

/** Normalise any numeric-ish value to a 2 decimal string for MySQL DECIMAL. */
export function money(value) {
  return toDecimal(value).toFixed(2);
}

export function addMoney(a, b) {
  return toDecimal(a).plus(toDecimal(b)).toFixed(2);
}

export function subtractMoney(a, b) {
  return toDecimal(a).minus(toDecimal(b)).toFixed(2);
}

export function isGreaterOrEqual(a, b) {
  return toDecimal(a).gte(toDecimal(b));
}

export function isGreaterThan(a, b) {
  return toDecimal(a).gt(toDecimal(b));
}

export function absMoney(value) {
  return toDecimal(value).abs().toFixed(2);
}
