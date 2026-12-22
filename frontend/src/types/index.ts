export type OrderSide = "BUY" | "SELL";
export type OrderType = "LIMIT" | "MARKET";
export type OrderStatus = "OPEN" | "FILLED" | "CANCELLED" | "PARTIALLY_FILLED";

export interface User {
  id: number;
  username: string;
  email: string;
  canAddTestFunds: boolean; // one account only, enforced by the backend
}

export interface Market {
  id: number;
  name: string;
  symbol: string; // "sol"
  baseAsset: string;
  quoteAsset: string;
  simulated: boolean; // practice traders set the prices
}

export interface Ticker {
  lastPrice: number | null; // null until the first trade
  high24h: number | null;
  low24h: number | null;
  volume24h: number;
  change24h: number;
}

export interface BookLevel {
  price: number;
  qty: number;
}

export interface Orderbook {
  bids: BookLevel[]; // high → low
  asks: BookLevel[]; // low → high
  lastTradedPrice: number | null;
}

export interface Trade {
  price: number;
  qty: number;
  side: OrderSide;
  ts: number;
}

export interface Bar {
  time: number; // bucket start, ms
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface Balance {
  available: number;
  locked: number;
}

/** Net dollars and coins from all trades in one market, after fees. */
export interface Position {
  usd: number;
  qty: number;
  /** Bought coins still held, and what they cost with fees. */
  bought: number;
  cost: number;
  /** Profit from bought coins that were sold. */
  booked: number;
}

export interface Order {
  id: number;
  market: string;
  price: number;
  qty: number;
  filledQty: number;
  type: OrderType;
  side: OrderSide;
  status: OrderStatus;
  createdAt: string;
}

export interface Payment {
  orderId: string;
  inr: number;
  usd: number;
  status: "PENDING" | "COMPLETED" | "FAILED";
  createdAt: string;
}

export interface Fill {
  id: number;
  orderId: number;
  market: string;
  price: number;
  qty: number;
  role: "MAKER" | "TAKER";
  side: OrderSide;
  fee: number;
  feeAsset: string;
  createdAt: string;
}
