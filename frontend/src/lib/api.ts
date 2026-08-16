import type {
  Orderbook,
  MarketTicker,
  OrderItem,
  FillItem,
  CandleData,
  PlaceOrderPayload,
  PlaceOrderResponse,
  BalancesMap,
} from "../types";

// Fallback initial state
let mockBalances: BalancesMap = {
  USD: { available: 4201.32, locked: 350.0 },
  SOL: { available: 12.84, locked: 4.0 },
  BTC: { available: 0.245, locked: 0.05 },
  ETH: { available: 1.82, locked: 0.0 },
  AXIS: { available: 1540.0, locked: 0.0 },
};

const marketPrices: Record<string, number> = {
  "SOL/USD": 148.64,
  "BTC/USD": 67382.1,
  "ETH/USD": 3524.66,
  "AXIS/USD": 2.741,
};

let mockOrders: OrderItem[] = [
  {
    id: 10482,
    market: "SOL/USD",
    price: 143.2,
    qty: 4.0,
    filledQty: 0.0,
    type: "LIMIT",
    side: "BUY",
    status: "OPEN",
    createdAt: new Date(Date.now() - 14 * 60 * 1000).toISOString(),
  },
  {
    id: 10479,
    market: "BTC/USD",
    price: 68500.0,
    qty: 0.05,
    filledQty: 0.01,
    type: "LIMIT",
    side: "SELL",
    status: "PARTIALLY_FILLED",
    createdAt: new Date(Date.now() - 48 * 60 * 1000).toISOString(),
  },
];

let mockFills: FillItem[] = [
  {
    id: 8841,
    orderId: 10470,
    market: "SOL/USD",
    price: 148.64,
    qty: 0.84,
    type: "TAKER",
    side: "BUY",
    fee: 0.12,
    createdAt: new Date(Date.now() - 18 * 60 * 1000).toISOString(),
  },
  {
    id: 8839,
    orderId: 10465,
    market: "SOL/USD",
    price: 151.2,
    qty: 2.0,
    type: "MAKER",
    side: "SELL",
    fee: 0.15,
    createdAt: new Date(Date.now() - 180 * 60 * 1000).toISOString(),
  },
  {
    id: 8835,
    orderId: 10452,
    market: "BTC/USD",
    price: 67210.0,
    qty: 0.025,
    type: "TAKER",
    side: "BUY",
    fee: 0.84,
    createdAt: new Date(Date.now() - 600 * 60 * 1000).toISOString(),
  },
];

// Helper to generate realistic orderbook with cumulative depth bars
export function generateOrderbook(market: string): Orderbook {
  const basePrice = marketPrices[market] || 148.64;
  const tick = basePrice > 1000 ? 0.5 : basePrice > 10 ? 0.01 : 0.0001;

  const asks = [];
  let askCum = 0;
  for (let i = 1; i <= 14; i++) {
    const p = Number((basePrice + i * tick * (1 + (i % 3) * 0.4)).toFixed(basePrice > 100 ? 2 : 4));
    const q = Number((Math.random() * 4.5 + 0.35 + (i % 4) * 0.8).toFixed(3));
    askCum += q;
    asks.push({ orderId: 20000 + i, userId: 1, price: p, qty: q, total: askCum });
  }

  const bids = [];
  let bidCum = 0;
  for (let i = 1; i <= 14; i++) {
    const p = Number((basePrice - i * tick * (1 + (i % 3) * 0.4)).toFixed(basePrice > 100 ? 2 : 4));
    const q = Number((Math.random() * 4.5 + 0.35 + (i % 4) * 0.8).toFixed(3));
    bidCum += q;
    bids.push({ orderId: 30000 + i, userId: 2, price: p, qty: q, total: bidCum });
  }

  const maxTotal = Math.max(askCum, bidCum) || 1;
  const asksWithDepth = asks.map((a) => ({
    ...a,
    depth: Math.min(100, Math.round((a.total / maxTotal) * 100)),
  }));
  const bidsWithDepth = bids.map((b) => ({
    ...b,
    depth: Math.min(100, Math.round((b.total / maxTotal) * 100)),
  }));

  return {
    asks: asksWithDepth,
    bids: bidsWithDepth,
    lastTradedPrice: basePrice,
  };
}

export function generateCandles(market: string, interval: string = "1H"): CandleData[] {
  const base = marketPrices[market] || 148.64;
  const candles: CandleData[] = [];
  let cur = base * 0.94;
  const now = Date.now();
  const step = interval === "1m" ? 60000 : interval === "5m" ? 300000 : interval === "15m" ? 900000 : 3600000;

  for (let i = 35; i >= 0; i--) {
    const ts = now - i * step;
    const delta = (Math.random() - 0.48) * (base * 0.018);
    const open = cur;
    const close = Number((cur + delta).toFixed(2));
    const high = Number((Math.max(open, close) + Math.random() * (base * 0.009)).toFixed(2));
    const low = Number((Math.min(open, close) - Math.random() * (base * 0.009)).toFixed(2));
    const volume = Number((Math.random() * 2400 + 450).toFixed(1));
    candles.push({ timestamp: ts, open, high, low, close, volume });
    cur = close;
  }
  return candles;
}

export const api = {
  async getMarkets(): Promise<MarketTicker[]> {
    try {
      const res = await fetch("/api/markets");
      if (res.ok) return await res.json();
    } catch {
      // fallback
    }
    return [
      {
        symbol: "SOL/USD",
        name: "Solana",
        lastPrice: 148.64,
        bestBid: 148.62,
        bestAsk: 148.67,
        volume24h: 24820000,
        open24h: 141.82,
        high24h: 151.23,
        low24h: 139.87,
        change24h: 4.82,
      },
      {
        symbol: "BTC/USD",
        name: "Bitcoin",
        lastPrice: 67382.1,
        bestBid: 67380.0,
        bestAsk: 67385.0,
        volume24h: 1210000000,
        open24h: 66550.0,
        high24h: 68120.0,
        low24h: 66200.0,
        change24h: 1.24,
      },
      {
        symbol: "ETH/USD",
        name: "Ethereum",
        lastPrice: 3524.66,
        bestBid: 3524.1,
        bestAsk: 3525.2,
        volume24h: 487200000,
        open24h: 3538.1,
        high24h: 3590.0,
        low24h: 3495.0,
        change24h: -0.38,
      },
      {
        symbol: "AXIS/USD",
        name: "Axis Protocol",
        lastPrice: 2.741,
        bestBid: 2.738,
        bestAsk: 2.744,
        volume24h: 3120000,
        open24h: 2.798,
        high24h: 2.85,
        low24h: 2.68,
        change24h: -2.06,
      },
    ];
  },

  async getOrderbook(market: string): Promise<Orderbook> {
    try {
      const sym = market.toLowerCase().replace("/usd", "").replace("/", "");
      const res = await fetch(`/api/markets/${sym}/orderbook`);
      if (res.ok) {
        const raw = await res.json();
        // Calculate cumulative totals for depth bars
        let askCum = 0;
        const asks = (raw.asks || []).map((a: any) => {
          askCum += Number(a.qty);
          return { ...a, total: askCum };
        });
        let bidCum = 0;
        const bids = (raw.bids || []).map((b: any) => {
          bidCum += Number(b.qty);
          return { ...b, total: bidCum };
        });
        const maxTotal = Math.max(askCum, bidCum) || 1;
        return {
          asks: asks.map((a: any) => ({ ...a, depth: Math.round((a.total / maxTotal) * 100) })),
          bids: bids.map((b: any) => ({ ...b, depth: Math.round((b.total / maxTotal) * 100) })),
          lastTradedPrice: raw.lastTradedPrice ?? marketPrices[market] ?? 148.64,
        };
      }
    } catch {
      // fallback
    }
    return generateOrderbook(market);
  },

  async getCandles(market: string, interval: string = "1H"): Promise<CandleData[]> {
    try {
      const sym = market.toLowerCase().replace("/usd", "").replace("/", "");
      const res = await fetch(`/api/markets/${sym}/candles?interval=${interval}`);
      if (res.ok) return await res.json();
    } catch {
      // fallback
    }
    return generateCandles(market, interval);
  },

  async getBalances(): Promise<BalancesMap> {
    try {
      const res = await fetch("/api/orders/balance");
      if (res.ok) {
        const data = await res.json();
        mockBalances = { ...mockBalances, ...data };
        return mockBalances;
      }
    } catch {
      // fallback
    }
    return mockBalances;
  },

  async getOrders(): Promise<OrderItem[]> {
    try {
      const res = await fetch("/api/orders");
      if (res.ok) return await res.json();
    } catch {
      // fallback
    }
    return mockOrders;
  },

  async getFills(): Promise<FillItem[]> {
    try {
      const res = await fetch("/api/orders/fills");
      if (res.ok) return await res.json();
    } catch {
      // fallback
    }
    return mockFills;
  },

  async placeOrder(payload: PlaceOrderPayload): Promise<PlaceOrderResponse> {
    const tStart = performance.now();
    try {
      const sym = payload.market.toLowerCase().replace("/usd", "").replace("/", "");
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          market: sym,
          price: payload.price,
          qty: payload.qty,
          type: payload.type,
          side: payload.side,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const latencyMs = Number((performance.now() - tStart).toFixed(1));
        return { ...data, latencyMs };
      }
    } catch {
      // fallback in simulation mode
    }

    // Simulated ultra-fast RAM matching engine round-trip (< 10ms)
    await new Promise((r) => setTimeout(r, Math.random() * 5 + 4));
    const latencyMs = Number((performance.now() - tStart).toFixed(1));

    const newId = Math.floor(10000 + Math.random() * 90000);
    const isMarket = payload.type === "MARKET";
    const status = isMarket ? "FILLED" : "OPEN";
    const filledQty = isMarket ? payload.qty : 0;
    const remainingQty = isMarket ? 0 : payload.qty;

    const newOrder: OrderItem = {
      id: newId,
      market: payload.market,
      price: payload.price || marketPrices[payload.market] || 148.64,
      qty: payload.qty,
      filledQty,
      type: payload.type,
      side: payload.side,
      status,
      createdAt: new Date().toISOString(),
    };

    mockOrders = [newOrder, ...mockOrders];

    if (isMarket) {
      mockFills = [
        {
          id: Math.floor(8000 + Math.random() * 9000),
          orderId: newId,
          market: payload.market,
          price: newOrder.price,
          qty: payload.qty,
          type: "TAKER",
          side: payload.side,
          fee: Number((payload.qty * newOrder.price * 0.0005).toFixed(2)),
          createdAt: new Date().toISOString(),
        },
        ...mockFills,
      ];
    }

    // Update balances
    const [base, quote] = payload.market.split("/");
    const cost = payload.qty * (payload.price || marketPrices[payload.market] || 148.64);
    if (payload.side === "BUY") {
      if (mockBalances[quote]) {
        mockBalances[quote].available = Math.max(0, mockBalances[quote].available - cost);
      }
      if (mockBalances[base]) {
        mockBalances[base].available += payload.qty;
      }
    } else {
      if (mockBalances[base]) {
        mockBalances[base].available = Math.max(0, mockBalances[base].available - payload.qty);
      }
      if (mockBalances[quote]) {
        mockBalances[quote].available += cost;
      }
    }

    return {
      message: "Order placed",
      orderId: newId,
      status,
      filledQty,
      remainingQty,
      fills: isMarket ? 1 : 0,
      latencyMs,
    };
  },

  async cancelOrder(orderId: number): Promise<{ message: string }> {
    try {
      const res = await fetch(`/api/orders/${orderId}`, { method: "DELETE" });
      if (res.ok) return await res.json();
    } catch {
      // fallback
    }
    mockOrders = mockOrders.map((o) =>
      o.id === orderId ? { ...o, status: "CANCELLED" as const } : o
    );
    return { message: "Order cancelled" };
  },

  async deposit(asset: string, amount: number): Promise<{ message: string; balance: any }> {
    try {
      const res = await fetch("/api/orders/deposit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ asset, amount }),
      });
      if (res.ok) return await res.json();
    } catch {
      // fallback
    }
    if (!mockBalances[asset]) {
      mockBalances[asset] = { available: 0, locked: 0 };
    }
    mockBalances[asset].available += amount;
    return {
      message: `Deposited ${amount} ${asset}`,
      balance: mockBalances[asset],
    };
  },
};
