import { http } from "./client";
import type { Interval } from "../lib/intervals";
import { INTERVALS } from "../lib/intervals";
import type { Balance, Bar, Fill, Market, Order, Orderbook, OrderSide, OrderType, Position, Ticker } from "../types";

// Prisma sends Decimal columns as strings, so numbers are converted here once.
type Raw<T> = { [K in keyof T]: T[K] extends number ? number | string : T[K] };

// The backend sends 0 for a market that never traded.
export const toTicker = (data: Ticker): Ticker => ({ ...data, lastPrice: data.lastPrice || null });

export const exchange = {
  markets: () => http.get<Market[]>("/markets").then((r) => r.data),

  ticker: async (symbol: string): Promise<Ticker> => {
    const { data } = await http.get<Ticker>(`/markets/${symbol}/ticker`);
    return toTicker(data);
  },

  orderbook: (symbol: string) =>
    http.get<Orderbook>(`/markets/${symbol}/orderbook`).then((r) => r.data),

  candles: async (symbol: string, interval: Interval, limit = 500): Promise<Bar[]> => {
    const { key, ms } = INTERVALS[interval];
    const { data } = await http.get<(Raw<Omit<Bar, "time">> & { timestamp: string })[]>(
      `/markets/${symbol}/candles`,
      { params: { interval: key, limit, from: new Date(Date.now() - limit * ms).toISOString() } },
    );
    return data.map((c) => ({
      time: Date.parse(c.timestamp),
      open: Number(c.open),
      high: Number(c.high),
      low: Number(c.low),
      close: Number(c.close),
      volume: Number(c.volume),
    }));
  },

  balances: () => http.get<Record<string, Balance>>("/orders/balance").then((r) => r.data),

  positions: () => http.get<Record<string, Position>>("/orders/positions").then((r) => r.data),

  orders: async (params: { limit: number } | { status: "open" }): Promise<Order[]> => {
    const { data } = await http.get<Raw<Order>[]>("/orders", { params });
    return data.map((o) => ({
      ...o,
      id: Number(o.id),
      price: Number(o.price),
      qty: Number(o.qty),
      filledQty: Number(o.filledQty),
    }));
  },

  fills: async (limit: number): Promise<Fill[]> => {
    const { data } = await http.get<
      (Raw<Omit<Fill, "orderId" | "market" | "role">> & {
        originalOrderId: number;
        asset: string;
        fillType: Fill["role"];
      })[]
    >("/orders/fills", { params: { limit } });
    return data.map((f) => ({
      id: Number(f.id),
      orderId: f.originalOrderId,
      market: f.asset,
      role: f.fillType,
      side: f.side,
      price: Number(f.price),
      qty: Number(f.qty),
      fee: Number(f.fee),
      feeAsset: f.feeAsset,
      createdAt: f.createdAt,
    }));
  },

  /** `price` is only used by limit orders. The returned price is the average paid by a market order. */
  placeOrder: (order: { market: string; side: OrderSide; type: OrderType; price?: number; qty: number }) =>
    http
      .post<{ orderId: number; price: number; filledQty: number; remainingQty: number }>("/orders", order)
      .then((r) => r.data),

  cancelOrder: (id: number) => http.delete(`/orders/${id}`).then(() => undefined),

  deposit: (asset: string, amount: number) =>
    http.post("/orders/deposit", { asset, amount }).then(() => undefined),
};
