export interface Bar {
  timestamp: Date;
  open:   number;
  high:   number;
  low:    number;
  close:  number;
  volume: number;
}

/** Normally distributed random number. */
export const gaussian = () =>
  Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());

/** `count` bars from `start`, wandering at random and closing exactly on `endPrice`. */
export function randomBars(options: {
  start: number; stepMs: number; count: number; endPrice: number; volatility: number; volume: number;
}): Bar[] {
  const { start, stepMs, count, endPrice, volatility, volume } = options;
  // A walk in log price, gently pulled back so it never drifts out of sight.
  const walk = [0];
  for (let i = 0; i < count; i++) walk.push(walk[i] * 0.9995 + gaussian() * volatility);
  const priceAt = (i: number) => endPrice * Math.exp(walk[i] - walk[count]);

  return Array.from({ length: count }, (_, i) => {
    const open = priceAt(i);
    const close = priceAt(i + 1);
    const wick = () => 1 + Math.abs(gaussian()) * volatility * 0.4;
    const activity = 0.4 + Math.random() + Math.abs(walk[i + 1] - walk[i]) / volatility;
    return {
      timestamp: new Date(start + i * stepMs),
      open, close,
      high: Math.max(open, close) * wick(),
      low: Math.min(open, close) / wick(),
      volume: (volume / endPrice) * activity,
    };
  });
}

/** Combines bars into longer ones, e.g. minutes into hours. */
export function combineBars(bars: Bar[], ms: number): Bar[] {
  const out: Bar[] = [];
  for (const bar of bars) {
    const time = Math.floor(bar.timestamp.getTime() / ms) * ms;
    const last = out[out.length - 1];
    if (last?.timestamp.getTime() === time) {
      last.high = Math.max(last.high, bar.high);
      last.low = Math.min(last.low, bar.low);
      last.close = bar.close;
      last.volume += bar.volume;
    } else {
      out.push({ ...bar, timestamp: new Date(time) });
    }
  }
  return out;
}
