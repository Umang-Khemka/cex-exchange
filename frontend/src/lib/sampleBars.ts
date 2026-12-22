import type { Bar } from "../types";
import { INTERVALS, type Interval } from "./intervals";

const LAST_PRICE: Record<string, number> = { sol: 148.64, btc: 67382.1, axis: 2.741 };

/**
 * Placeholder history for a market with no trades yet. The chart always labels
 * it as sample data. Seeded, so it does not change between visits.
 */
export function sampleBars(symbol: string, interval: Interval, count = 300): Bar[] {
  let seed = [...`${symbol}${interval}`].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261);
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const { ms } = INTERVALS[interval];
  const volatility = 0.0011 * Math.sqrt(ms / 60_000) ** 0.75;
  const latest = Math.floor(Date.now() / ms) * ms;
  const bars: Bar[] = [];
  let close = LAST_PRICE[symbol] ?? 100;

  // Walk backwards so the series ends on the reference price.
  for (let i = 0; i < count; i++) {
    const move = (random() + random() - 0.98) * volatility;
    const open = close / (1 + move);
    const wick = () => 1 + random() * volatility * 0.5;
    bars.push({
      time: latest - i * ms,
      open,
      close,
      high: Math.max(open, close) * wick(),
      low: Math.min(open, close) / wick(),
      volume: (200 + random() * 900) * (1 + (Math.abs(move) / volatility) * 1.5),
    });
    close = open;
  }
  return bars.reverse();
}
