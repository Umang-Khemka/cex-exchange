import type {
  Orderbook,
  OrderbookLevel,
  OrderSide,
  AssetBalance,
  BalanceStore,
} from "../types/index.js";
import { add } from "./money.js";

export class InMemoryStore {
  private orderbooks: Map<string, Orderbook> = new Map();
  private balances:   BalanceStore           = new Map();
  private orderIdCounter: number = 1;
  private markets: Map<string, { id: number; baseAsset: string; quoteAsset: string }> = new Map();
  // ── Orderbook ────────────────────────────
  initMarket(market: string): void {
    if (!this.orderbooks.has(market)) {
      this.orderbooks.set(market, {
        bids: [],
        asks: [],
        lastTradedPrice: null,
      });
    }
  }

  getOrderbook(market: string): Orderbook {
    const ob = this.orderbooks.get(market);
    if (!ob) throw new Error(`Market ${market} not initialised`);
    return ob;
  }

  addBid(market: string, level: OrderbookLevel): void {
    const ob = this.getOrderbook(market);
    ob.bids.push(level);
    ob.bids.sort((a, b) => b.price - a.price); // HIGH → LOW
  }

  addAsk(market: string, level: OrderbookLevel): void {
    const ob = this.getOrderbook(market);
    ob.asks.push(level);
    ob.asks.sort((a, b) => a.price - b.price); // LOW → HIGH
  }

  removeBid(market: string, orderId: number): void {
    const ob = this.getOrderbook(market);
    ob.bids = ob.bids.filter((b) => b.orderId !== orderId);
  }

  removeAsk(market: string, orderId: number): void {
    const ob = this.getOrderbook(market);
    ob.asks = ob.asks.filter((a) => a.orderId !== orderId);
  }

  /** Finds a resting order in any market. */
  findOrder(orderId: number): { market: string; side: OrderSide; level: OrderbookLevel } | null {
    for (const [market, ob] of this.orderbooks) {
      const bid = ob.bids.find((l) => l.orderId === orderId);
      if (bid) return { market, side: "BUY", level: bid };
      const ask = ob.asks.find((l) => l.orderId === orderId);
      if (ask) return { market, side: "SELL", level: ask };
    }
    return null;
  }

  /** The book as shown to the public, without order or user ids. */
  publicOrderbook(market: string) {
    const ob = this.getOrderbook(market);
    // Orders at the same price are shown as one level.
    const levels = (orders: OrderbookLevel[]) => {
      const out: { price: number; qty: number }[] = [];
      for (const { price, qty } of orders) {
        const last = out[out.length - 1];
        if (last?.price === price) last.qty = add(last.qty, qty);
        else if (out.length === 20) break;
        else out.push({ price, qty });
      }
      return out;
    };
    return {
      bids:            levels(ob.bids),
      asks:            levels(ob.asks),
      lastTradedPrice: ob.lastTradedPrice,
    };
  }

  setLastTradedPrice(market: string, price: number): void {
    this.getOrderbook(market).lastTradedPrice = price;
  }

  // ── Balances ─────────────────────────────
  initUserBalance(userId: number, asset: string, available = 0): void {
    if (!this.balances.has(userId)) {
      this.balances.set(userId, new Map());
    }
    const userMap = this.balances.get(userId)!;
    if (!userMap.has(asset)) {
      userMap.set(asset, { available, locked: 0 });
    }
  }

  getBalance(userId: number, asset: string): AssetBalance {
    const b = this.balances.get(userId)?.get(asset);
    if (!b) throw new Error(`No balance for user ${userId} asset ${asset}`);
    return b;
  }

  setOrderIdCounter(lastId: number): void {
    this.orderIdCounter = lastId;
  }

  generateOrderId(): number {
    return ++this.orderIdCounter;
  }

  hasFunds(userId: number, asset: string, amount: number): boolean {
    return (this.balances.get(userId)?.get(asset)?.available ?? 0) >= amount;
  }

  /** Adds (or, if negative, removes) funds. Creates the balance on first use. */
  adjustBalance(userId: number, asset: string, available: number, locked: number): void {
    this.initUserBalance(userId, asset);
    const b = this.getBalance(userId, asset);
    b.available = add(b.available, available);
    b.locked    = add(b.locked, locked);
  }

  getAllBalances(): BalanceStore {
    return this.balances;
  }

  debugOrderbook(market: string): void {
    const ob = this.getOrderbook(market);
    console.log(`\n=== ORDERBOOK [${market.toUpperCase()}] ===`);
    ob.asks.slice(0, 5).forEach((a) => console.log(`  ASK $${a.price} | qty: ${a.qty}`));
    console.log(`  Last: $${ob.lastTradedPrice}`);
    ob.bids.slice(0, 5).forEach((b) => console.log(`  BID $${b.price} | qty: ${b.qty}`));
    console.log("===========================\n");
  }

  setMarket(symbol: string, data: { id: number; baseAsset: string; quoteAsset: string }): void {
    this.markets.set(symbol, data);
  }

  getMarket(symbol: string) {
    return this.markets.get(symbol);
  }
}

export const store = new InMemoryStore();