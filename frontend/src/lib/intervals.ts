export const INTERVALS = {
  "1m": { key: "ONE_MINUTE", ms: 60_000 },
  "5m": { key: "FIVE_MINUTES", ms: 5 * 60_000 },
  "15m": { key: "FIFTEEN_MINUTES", ms: 15 * 60_000 },
  "1h": { key: "ONE_HOUR", ms: 60 * 60_000 },
  "4h": { key: "FOUR_HOURS", ms: 4 * 60 * 60_000 },
  "1D": { key: "ONE_DAY", ms: 24 * 60 * 60_000 },
} as const;

export type Interval = keyof typeof INTERVALS;
export const INTERVAL_NAMES = Object.keys(INTERVALS) as Interval[];
