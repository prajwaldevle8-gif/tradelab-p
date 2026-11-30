export const UNITS_PER_COIN = 100_000_000;

export function usdToCents(value) {
  if (typeof value !== 'string' || !/^\d+(\.\d{1,2})?$/.test(value)) {
    throw new Error('Amount must be a positive USD string with up to 2 decimals');
  }
  const [whole, fraction = ''] = value.split('.');
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  if (!Number.isSafeInteger(cents) || cents <= 0) throw new Error('Invalid amount');
  return cents;
}

export function quantityToUnits(value) {
  if (typeof value !== 'string' || !/^\d+(\.\d{1,8})?$/.test(value)) {
    throw new Error('Quantity must be a positive number with up to 8 decimals');
  }
  const [whole, fraction = ''] = value.split('.');
  const units = Number(whole) * UNITS_PER_COIN + Number(fraction.padEnd(8, '0'));
  if (!Number.isSafeInteger(units) || units <= 0) throw new Error('Invalid quantity');
  return units;
}

export function unitsToNumber(units) {
  return units / UNITS_PER_COIN;
}

export function formatUsd(cents) {
  return (cents / 100).toFixed(2);
}

export function tradeCostCents(qtyUnits, priceCents) {
  // BigInt keeps intermediate multiplication exact.
  return Number((BigInt(qtyUnits) * BigInt(priceCents) + 50_000_000n) / 100_000_000n);
}
