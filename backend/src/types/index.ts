export type OrderSide = "BUY" | "SELL";
export type OrderType = "LIMIT" | "MARKET";
export type OrderStatus = "OPEN" | "FILLED" | "CANCELLED" | "PARTIALLY_FILLED";
export type FillType = "MAKER" | "TAKER";

// ── Orderbook ──────────────────────────────
export interface OrderbookLevel {
  orderId: number;
  userId:  number;
  price:   number;
  qty:     number;
  locked:  number; // funds still reserved: quote asset for bids, base asset for asks
}

export interface Orderbook {
  bids: OrderbookLevel[]; // HIGH → LOW
  asks: OrderbookLevel[]; // LOW  → HIGH
  lastTradedPrice: number | null;
}

// ── Balances ───────────────────────────────
export interface AssetBalance {
  available: number;
  locked:    number;
}

export type BalanceStore = Map<number, Map<string, AssetBalance>>;

// ── Matching engine ────────────────────────
export interface NewOrder {
  orderId: number;
  userId:  number;
  market:  string;
  price?:  number; // LIMIT only
  qty:     number;
  type:    OrderType;
  side:    OrderSide;
}

export interface FillRow {
  userId:          number;
  originalOrderId: number;
  asset:           string; // market symbol
  side:            OrderSide;
  fillType:        FillType;
  price:           number;
  qty:             number;
  fee:             number;
  feeAsset:        string;
}

export interface BalanceChange {
  userId:    number;
  asset:     string;
  available: number;
  locked:    number;
}

/** Everything one order changed. Saved to the database as a single unit. */
export interface OrderResult {
  order: {
    id:        number;
    userId:    number;
    marketId:  number;
    market:    string;
    price:     number;
    qty:       number;
    filledQty: number;
    type:      OrderType;
    side:      OrderSide;
    status:    OrderStatus;
  };
  makerFills: { orderId: number; qty: number }[];
  fills:      FillRow[];
  balances:   BalanceChange[];
  trades:     { price: number; qty: number }[];
}

export type DbJob =
  | { type: "PLACE_ORDER";  data: OrderResult & { ts: number } }
  | { type: "CANCEL_ORDER"; data: { orderId: number; balance: BalanceChange } };

// ── Request bodies ─────────────────────────
export interface CreateOrderBody {
  market: string;
  price?: number;
  qty:    number;
  type:   OrderType;
  side:   OrderSide;
}

export interface RegisterBody {
  username: string;
  password: string;
}

// ── JWT ────────────────────────────────────
export interface JwtPayload {
  userId:   number;
  username: string;
  email:    string;
}