import { prisma } from "./db.js";
import { store } from "./store.js";
import { wsManager } from "./websocket.js";

export async function getTicker(symbol: string) {
  const ob = store.getOrderbook(symbol);
  const candles = await prisma.candle.findMany({
    where:   { market: symbol, interval: "ONE_HOUR", timestamp: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
    orderBy: { timestamp: "asc" },
  });

  const open24h   = Number(candles[0]?.open ?? 0);
  const lastPrice = ob.lastTradedPrice ?? 0;
  return {
    symbol,
    lastPrice,
    bestBid:   ob.bids[0]?.price ?? null,
    bestAsk:   ob.asks[0]?.price ?? null,
    volume24h: candles.reduce((sum, c) => sum + Number(c.volume), 0),
    open24h,
    high24h:   Math.max(...candles.map((c) => Number(c.high))),
    low24h:    Math.min(...candles.map((c) => Number(c.low))),
    change24h: open24h ? ((lastPrice - open24h) / open24h) * 100 : 0,
  };
}

const INTERVAL_MS = 2000;
const changed = new Set<string>();

/** Every open page gets the new numbers within a couple of seconds, however many trades there are. */
export function tickerChanged(market: string) {
  if (changed.size === 0) setTimeout(sendTickers, INTERVAL_MS);
  changed.add(market);
}

async function sendTickers() {
  const markets = [...changed];
  changed.clear();
  if (!wsManager.hasClients()) return;
  for (const market of markets) {
    try {
      wsManager.broadcastTicker(market, await getTicker(market));
    } catch (error: any) {
      console.error(`❌ Ticker for ${market} failed:`, error.message);
    }
  }
}
