// Amounts are stored as Decimal(20, 8). Doing the arithmetic in whole units of
// 0.00000001 keeps memory and the database identical, with no float drift.
const SCALE = 100_000_000n;

const toUnits = (value: number) => BigInt(Math.round(value * 1e8));
const fromUnits = (units: bigint) => Number(units) / 1e8;

export const add = (a: number, b: number) => fromUnits(toUnits(a) + toUnits(b));
export const sub = (a: number, b: number) => fromUnits(toUnits(a) - toUnits(b));

export const mulFloor = (a: number, b: number) => fromUnits((toUnits(a) * toUnits(b)) / SCALE);
export const mulCeil = (a: number, b: number) =>
  fromUnits((toUnits(a) * toUnits(b) + SCALE - 1n) / SCALE);

/** A finite, positive number that fits in 8 decimals and stays exact as a JS number. */
export const isAmount = (value: unknown): value is number =>
  typeof value === "number" &&
  Number.isFinite(value) &&
  value > 0 &&
  value * 1e8 <= Number.MAX_SAFE_INTEGER &&
  Number(value.toFixed(8)) === value;
