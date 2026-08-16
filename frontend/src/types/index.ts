export type OrderSide = "BUY" | "SELL";
export type OrderType = "LIMIT" | "MARKET";
export type OrderStatus = "OPEN" | "FILLED" | "CANCELLED" | "PARTIALLY_FILLED";
export type FillType = "MAKER" | "TAKER";

export interface OrderbookLevel {
  orderId: number;
  userId: number;
  price: number;
  qty: number;
  total?: number;
  depth?: number; // 0 to 100 percentage for depth bar
}

export interface Orderbook {
  bids: OrderbookLevel[]; // HIGH → LOW
  asks: OrderbookLevel[]; // LOW → HIGH
  lastTradedPrice: number | null;
}

export interface AssetBalance {
  available: number;
  locked: number;
}

export type BalancesMap = Record<string, AssetBalance>;

export interface MarketInfo {
  id: number;
  symbol: string;
  name: string;
  baseAsset: string;
  quoteAsset: string;
  priceDecimals: number;
  qtyDecimals: number;
}

export interface MarketTicker {
  symbol: string;
  name?: string;
  lastPrice: number;
  bestBid?: number | null;
  bestAsk?: number | null;
  volume24h: number;
  open24h: number;
  high24h: number;
  low24h: number;
  change24h: number;
}

export interface MarketTrade {
  id: string;
  price: number;
  qty: number;
  side: OrderSide;
  ts: number;
}

export interface OrderItem {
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

export interface FillItem {
  id: number;
  orderId: number;
  market: string;
  price: number;
  qty: number;
  type: FillType;
  side: OrderSide;
  fee: number;
  createdAt: string;
}

export interface CandleData {
  timestamp: string | number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface PlaceOrderPayload {
  market: string;
  price?: number;
  qty: number;
  type: OrderType;
  side: OrderSide;
}

export interface PlaceOrderResponse {
  message: string;
  orderId: number;
  status: OrderStatus;
  filledQty: number;
  remainingQty: number;
  fills: number;
  latencyMs: number;
}

export interface WSState {
  isConnected: boolean;
  isSimulated: boolean;
  latencyMs: number;
}

export interface User {
  id: string;
  username: string;
  email: string;
  createdAt: string;
}