import { store as liveStore, type InMemoryStore } from "./store.js";
import { calculateFee } from "./fee.js";
import { add, mulCeil, mulFloor, sub } from "./money.js";
import type { BalanceChange, NewOrder, OrderbookLevel, OrderResult, OrderStatus } from "../types/index.js";

/** The order can't be accepted. The message is safe to show to the user. */
export class OrderRejected extends Error {}

/** Applies balance changes to memory and collects the totals for the database. */
class Ledger {
  private changes = new Map<string, BalanceChange>();

  constructor(private store: InMemoryStore) {}

  apply(userId: number, asset: string, available: number, locked: number) {
    this.store.adjustBalance(userId, asset, available, locked);
    const key = `${userId}:${asset}`;
    const total = this.changes.get(key) ?? { userId, asset, available: 0, locked: 0 };
    total.available = add(total.available, available);
    total.locked = add(total.locked, locked);
    this.changes.set(key, total);
  }

  totals() {
    return [...this.changes.values()];
  }
}

/**
 * Matches an order against the book, all in memory and without awaiting, so no
 * other order can run in between. It is checked in full before anything changes.
 */
export function placeOrder(input: NewOrder, store: InMemoryStore = liveStore): OrderResult {
  const { orderId, userId, market, qty, type, side } = input;
  const info = store.getMarket(market);
  if (!info) throw new OrderRejected("Market not found");
  const { baseAsset, quoteAsset } = info;
  const buying = side === "BUY";
  const limit = type === "LIMIT" ? input.price! : null;
  const ob = store.getOrderbook(market);

  // ── 1. Decide what would trade ─────────────────────
  const matches: { level: OrderbookLevel; qty: number; cost: number }[] = [];
  let remaining = qty;
  for (const level of buying ? ob.asks : ob.bids) {
    if (remaining <= 0) break;
    if (limit !== null && (buying ? level.price > limit : level.price < limit)) break;
    if (level.userId === userId) continue; // never trade with yourself
    const fillQty = Math.min(remaining, level.qty);
    matches.push({ level, qty: fillQty, cost: mulFloor(fillQty, level.price) });
    remaining = sub(remaining, fillQty);
  }
  const filledQty = sub(qty, remaining);
  const spent = matches.reduce((sum, m) => add(sum, m.cost), 0);

  // ── 2. Check it can be accepted ────────────────────
  if (limit === null && matches.length === 0) {
    throw new OrderRejected(`No ${buying ? "sellers" : "buyers"} right now. Try a limit order.`);
  }
  // A limit order needs funds for its full size. A market order only needs
  // funds for what trades now, because the rest is cancelled.
  const needed = buying
    ? limit !== null ? mulCeil(qty, limit) : spent
    : limit !== null ? qty : filledQty;
  if (!store.hasFunds(userId, buying ? quoteAsset : baseAsset, needed)) {
    throw new OrderRejected("Insufficient balance");
  }

  // ── 3. Settle ──────────────────────────────────────
  const ledger = new Ledger(store);
  const fills: OrderResult["fills"] = [];

  // The taker pays straight from available funds at the real trade prices, so
  // nothing is over-reserved when a limit order fills at a better price.
  ledger.apply(userId, buying ? quoteAsset : baseAsset, buying ? -spent : -filledQty, 0);

  for (const { level, qty: fillQty, cost } of matches) {
    const maker = level.userId;
    const makerOrderId = level.orderId;

    // Buyers receive the base asset and sellers the quote asset, less the fee.
    const takerGets = buying ? fillQty : cost;
    const makerGets = buying ? cost : fillQty;
    const takerAsset = buying ? baseAsset : quoteAsset;
    const makerAsset = buying ? quoteAsset : baseAsset;
    const takerFee = calculateFee(takerGets, "TAKER");
    const makerFee = calculateFee(makerGets, "MAKER");
    ledger.apply(userId, takerAsset, sub(takerGets, takerFee), 0);
    ledger.apply(maker, makerAsset, sub(makerGets, makerFee), 0);

    // The maker pays from locked funds. A finished order releases any rounding.
    const makerPays = buying ? fillQty : cost;
    level.qty = sub(level.qty, fillQty);
    const release = level.qty === 0 ? sub(level.locked, makerPays) : 0;
    level.locked = sub(level.locked, add(makerPays, release));
    ledger.apply(maker, buying ? baseAsset : quoteAsset, release, -add(makerPays, release));

    const common = { asset: market, price: level.price, qty: fillQty };
    fills.push(
      {
        ...common, userId: maker, originalOrderId: makerOrderId,
        side: buying ? "SELL" : "BUY", fillType: "MAKER", fee: makerFee, feeAsset: makerAsset,
      },
      {
        ...common, userId, originalOrderId: orderId,
        side, fillType: "TAKER", fee: takerFee, feeAsset: takerAsset,
      },
    );

    if (level.qty === 0) {
      if (buying) store.removeAsk(market, makerOrderId);
      else store.removeBid(market, makerOrderId);
    }
    store.setLastTradedPrice(market, level.price);
  }

  // ── 4. Rest what's left of a limit order in the book ─
  if (limit !== null && remaining > 0) {
    const locked = buying ? mulCeil(remaining, limit) : remaining;
    ledger.apply(userId, buying ? quoteAsset : baseAsset, -locked, locked);
    const level = { orderId, userId, price: limit, qty: remaining, locked };
    if (buying) store.addBid(market, level);
    else store.addAsk(market, level);
  }

  let status: OrderStatus = "FILLED";
  if (remaining > 0) status = limit === null ? "CANCELLED" : filledQty > 0 ? "PARTIALLY_FILLED" : "OPEN";

  return {
    order: {
      id: orderId, userId, marketId: info.id, market, qty, filledQty, type, side, status,
      price: limit ?? Number((spent / filledQty).toFixed(8)), // market orders keep their average price
    },
    makerFills: matches.map((m) => ({ orderId: m.level.orderId, qty: m.qty })),
    fills,
    balances: ledger.totals(),
    trades: matches.map((m) => ({ price: m.level.price, qty: m.qty })),
  };
}

/** Takes a resting order off the book and releases its funds. Null if it isn't there. */
export function cancelOrder(orderId: number, userId: number, store: InMemoryStore = liveStore) {
  const found = store.findOrder(orderId);
  if (!found || found.level.userId !== userId) return null;
  const { market, side, level } = found;
  const { baseAsset, quoteAsset } = store.getMarket(market)!;

  if (side === "BUY") store.removeBid(market, orderId);
  else store.removeAsk(market, orderId);

  const ledger = new Ledger(store);
  ledger.apply(userId, side === "BUY" ? quoteAsset : baseAsset, level.locked, -level.locked);
  return { market, balance: ledger.totals()[0] };
}
