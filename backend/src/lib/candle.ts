import type { CandleInterval, Prisma } from "../generated/prisma/client.js";

export const INTERVALS: Record<CandleInterval, number> = {
  ONE_MINUTE:      60_000,
  FIVE_MINUTES:    5  * 60_000,
  FIFTEEN_MINUTES: 15 * 60_000,
  ONE_HOUR:        60 * 60_000,
  FOUR_HOURS:      4  * 60 * 60_000,
  ONE_DAY:         24 * 60 * 60_000,
};

/** Adds the trades of one order to the current candle of every interval. */
export async function updateCandles(
  tx: Prisma.TransactionClient,
  { marketId, market, trades, ts }: {
    marketId: number;
    market:   string;
    trades:   { price: number; qty: number }[]; // in the order they happened
    ts:       number;
  },
) {
  if (trades.length === 0) return;
  const prices = trades.map((t) => t.price);
  const high   = Math.max(...prices);
  const low    = Math.min(...prices);
  const close  = prices[prices.length - 1];
  const volume = Number(trades.reduce((sum, t) => sum + t.qty, 0).toFixed(8));

  for (const [interval, ms] of Object.entries(INTERVALS) as [CandleInterval, number][]) {
    // snap to the bucket start, e.g. 14:37 → 14:00 for 1h
    const timestamp = new Date(Math.floor(ts / ms) * ms);
    const where = { market_interval_timestamp: { market, interval, timestamp } };
    const existing = await tx.candle.findUnique({ where });
    if (existing) {
      await tx.candle.update({
        where,
        data: {
          high:   Math.max(Number(existing.high), high),
          low:    Math.min(Number(existing.low), low),
          close,
          volume: { increment: volume },
        },
      });
    } else {
      await tx.candle.create({
        data: { marketId, market, interval, timestamp, open: prices[0], high, low, close, volume },
      });
    }
  }
}
