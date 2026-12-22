const DEFAULT = 50;
const MAX = 500;

/** How many rows to return for a `?limit=` value. Anything invalid gets the default. */
export function historyLimit(value: unknown): number {
  const limit = Number(value);
  return Number.isInteger(limit) && limit > 0 ? Math.min(limit, MAX) : DEFAULT;
}
