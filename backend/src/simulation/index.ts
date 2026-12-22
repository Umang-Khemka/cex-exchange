import { INTERVALS } from "../lib/candle.js";
import { prisma } from "../lib/db.js";
import { OrderRejected } from "../lib/engine.js";
import { broadcastBook, submitCancel, submitOrder } from "../lib/orders.js";
import { dbQueue } from "../lib/queue.js";
import { store } from "../lib/store.js";
import type { CandleInterval } from "../generated/prisma/client.js";
import { combineBars, gaussian, randomBars } from "./history.js";
import { planQuotes, type Quote } from "./quotes.js";

// Practice traders. A maker keeps the order book full and a taker trades against it.
// They use the same engine, fees and database as everyone else, so real users can
// trade with them. Prices are invented: they start near `price` and wander at random.

/** `volatility` is the typical move per minute, `tick` the gap between price levels. */
const MARKETS: Record<string, { price: number; tick: number; volatility: number }> = {
  sol:  { price: 150,    tick: 0.05,  volatility: 0.0009 },
  btc:  { price: 67_000, tick: 10,    volatility: 0.0006 },
  axis: { price: 13,     tick: 0.005, volatility: 0.0005 },
};

const LEVELS = 15;
const FUNDS: Record<string, number> = { USD: 20_000_000, SOL: 100_000, BTC: 250, AXIS: 1_000_000 };
const BOTS = ["sim-maker", "sim-taker"].map((username) => ({ username, email: `${username}@simulation.invalid` }));
const NO_PASSWORD = "!"; // not a valid hash, so nobody can log in as a bot

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const KEEP_BOT_ROWS_FOR = 60 * MINUTE;
const HOUSEKEEPING_EVERY = 10 * MINUTE;
const MAX_WAITING_WRITES = 50;

export const simulationEnabled = () => process.env.SIMULATE_MARKET === "on";

const random = (min: number, max: number) => min + Math.random() * (max - min);

/** Order size in coins for a dollar amount, to a sensible number of decimals. */
const sizeFor = (usd: number, price: number) =>
  Math.max(Number((usd / price).toFixed(price > 1000 ? 5 : 2)), price > 1000 ? 0.00001 : 0.01);

export async function startSimulation() {
  if (!simulationEnabled()) return removeBotOrders();

  const [maker, taker] = await Promise.all(BOTS.map(botAccount));
  await topUp([maker, taker]);

  for (const [market, settings] of Object.entries(MARKETS)) {
    if (!store.getMarket(market)) continue;
    const price = store.getOrderbook(market).lastTradedPrice ?? settings.price;
    await addHistory(market, price, settings.volatility);
    store.setLastTradedPrice(market, price);
    trade(market, price, maker, taker);
  }

  setInterval(() => {
    Promise.all([topUp([maker, taker]), deleteOldBotRows([maker, taker])])
      .catch((error) => console.error("❌ Simulation housekeeping failed:", error.message));
  }, HOUSEKEEPING_EVERY);
  console.log("🤖 Market simulation is on");
}

async function botAccount({ username, email }: { username: string; email: string }) {
  const user = await prisma.user.findUnique({ where: { username } })
    ?? await prisma.user.create({ data: { username, email, password: NO_PASSWORD } });
  if (user.password !== NO_PASSWORD) throw new Error(`The username ${username} belongs to a real account`);
  return user.id;
}

async function topUp(bots: number[]) {
  for (const userId of bots) {
    for (const [asset, target] of Object.entries(FUNDS)) {
      if (store.hasFunds(userId, asset, target / 2)) continue;
      await prisma.balance.upsert({
        where:  { userId_asset: { userId, asset } },
        update: { available: { increment: target } },
        create: { userId, asset, available: target, locked: 0 },
      });
      store.adjustBalance(userId, asset, target, 0);
    }
  }
}

/** Runs one market until the server stops. */
function trade(market: string, start: number, maker: number, taker: number) {
  const { tick, volatility } = MARKETS[market];
  let fair = start;
  let last = Date.now();

  const step = async () => {
    const now = Date.now();
    const minutes = Math.min((now - last) / MINUTE, 1);
    last = now;
    // If the database can't keep up, wait for it rather than piling up work.
    if ((await dbQueue.getWaitingCount()) > MAX_WAITING_WRITES) return;

    // A random walk that is slowly pulled home, and nudged by where people really trade.
    const traded = store.getOrderbook(market).lastTradedPrice ?? fair;
    fair += (traded - fair) * 0.05 + (start - fair) * (minutes / 4000);
    fair *= Math.exp(gaussian() * volatility * Math.sqrt(minutes));

    const { bids, asks } = store.getOrderbook(market);
    const quotes = [
      ...bids.map((l) => ({ ...l, side: "BUY" as const })),
      ...asks.map((l) => ({ ...l, side: "SELL" as const })),
    ].filter((l) => l.userId === maker);
    const { cancel, place } = planQuotes<Quote & { orderId: number }>(fair, tick, LEVELS, quotes);

    const saves: Promise<unknown>[] = [];
    for (const quote of cancel) {
      const done = submitCancel(quote.orderId, maker, { broadcast: false });
      if (done) saves.push(done.saved);
    }
    for (const { side, price, depth } of place) {
      const qty = sizeFor(random(300, 1500) * (1 + depth * 0.4), price);
      saves.push(submitOrder({ userId: maker, market, side, type: "LIMIT", price, qty }, { broadcast: false }).saved);
    }

    // Mostly small trades, now and then a big one.
    const usd = Math.random() < 0.06 ? random(2000, 8000) : random(20, 900);
    const side = Math.random() < 0.5 ? "BUY" : "SELL";
    saves.push(submitOrder({ userId: taker, market, side, type: "MARKET", qty: sizeFor(usd, fair) }, { broadcast: false }).saved);
    broadcastBook(market);
    await Promise.all(saves);
  };

  const loop = async () => {
    try {
      await step();
    } catch (error: any) {
      if (!(error instanceof OrderRejected)) console.error(`❌ Simulation (${market}):`, error.message);
    }
    setTimeout(loop, random(1000, 3500));
  };
  loop();
}

/** Gives a market that has hardly traded a past, so its charts aren't empty. Existing candles are never changed. */
async function addHistory(market: string, price: number, volatility: number) {
  if (await prisma.candle.count({ where: { market, interval: "ONE_HOUR" } }) >= 100) return;

  const now = Math.floor(Date.now() / MINUTE) * MINUTE;
  const recentStart = Math.floor(now / DAY) * DAY - 5 * DAY;
  const minutes = randomBars({
    start: recentStart, stepMs: MINUTE, count: (now - recentStart) / MINUTE, endPrice: price, volatility, volume: 8000,
  });
  const days = 500;
  const hours = randomBars({
    start: recentStart - days * DAY, stepMs: 60 * MINUTE, count: days * 24, endPrice: minutes[0].open,
    volatility: volatility * 6, volume: 8000 * 60,
  });

  const { id: marketId } = store.getMarket(market)!;
  const digits = price >= 10 ? 2 : 4;
  for (const [interval, ms] of Object.entries(INTERVALS) as [CandleInterval, number][]) {
    const older = ms >= 60 * MINUTE ? combineBars(hours, ms) : [];
    const bars = [...older, ...combineBars(minutes, ms)].slice(-1500);
    await prisma.candle.createMany({
      data: bars.map((b) => ({
        marketId, market, interval, timestamp: b.timestamp,
        open: b.open.toFixed(digits), high: b.high.toFixed(digits),
        low: b.low.toFixed(digits), close: b.close.toFixed(digits), volume: b.volume.toFixed(4),
      })),
      skipDuplicates: true,
    });
  }
}

/** Bots make thousands of rows an hour. Real users' orders and fills are separate rows and always stay. */
export async function deleteOldBotRows(bots: number[]) {
  const before = new Date(Date.now() - KEEP_BOT_ROWS_FOR);
  const old = { userId: { in: bots }, createdAt: { lt: before } };
  await prisma.fill.deleteMany({ where: old });
  await prisma.feeCollection.deleteMany({ where: old });
  await prisma.order.deleteMany({
    where: { userId: { in: bots }, updatedAt: { lt: before }, status: { in: ["FILLED", "CANCELLED"] }, fills: { none: {} } },
  });
}

/** With the simulation off, quotes left from last time would sit in the book at stale prices. */
async function removeBotOrders() {
  const bots = await prisma.user.findMany({
    where: { username: { in: BOTS.map((b) => b.username) }, password: NO_PASSWORD }, select: { id: true },
  });
  for (const { id } of bots) {
    const open = await prisma.order.findMany({
      where: { userId: id, status: { in: ["OPEN", "PARTIALLY_FILLED"] } }, select: { id: true },
    });
    for (const order of open) await submitCancel(order.id, id)?.saved;
  }
}
