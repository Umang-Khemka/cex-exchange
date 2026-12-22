import { create } from "zustand";
import { exchange } from "../api/exchange";
import { INTERVALS, type Interval } from "../lib/intervals";
import { sampleBars } from "../lib/sampleBars";
import { socket } from "../lib/websocket";
import type { Bar, Market, Orderbook, Ticker, Trade } from "../types";
import { useAccountStore } from "./accountStore";

interface MarketState {
  markets: Market[];
  tickers: Record<string, Ticker>;
  symbol: string | null;
  interval: Interval;
  book: Orderbook | null;
  trades: Trade[];
  /** `sample` marks placeholder history for a market that has never traded. */
  chart: { key: string; bars: Bar[]; sample: boolean } | null;
  connected: boolean;
  loadMarkets: () => Promise<void>;
  loadTickers: () => Promise<void>;
  open: (symbol: string, interval: Interval) => Promise<void>;
}

export const useMarketStore = create<MarketState>((set, get) => ({
  markets: [],
  tickers: {},
  symbol: null,
  interval: "1h",
  book: null,
  trades: [],
  chart: null,
  connected: true,

  loadMarkets: async () => {
    try {
      set({ markets: await exchange.markets() });
      await get().loadTickers();
    } catch {
      setTimeout(() => get().loadMarkets(), 3000);
    }
  },

  loadTickers: async () => {
    await Promise.allSettled(
      get().markets.map(async ({ symbol }) => {
        const ticker = await exchange.ticker(symbol);
        set((s) => ({ tickers: { ...s.tickers, [symbol]: ticker } }));
      }),
    );
  },

  open: async (symbol, interval) => {
    const key = `${symbol}:${interval}`;
    if (get().symbol !== symbol) set({ symbol, book: null, trades: [] });
    set({ interval });
    socket.watch(symbol);

    const current = () => get().symbol === symbol && get().interval === interval;
    const [book, bars] = await Promise.allSettled([
      exchange.orderbook(symbol),
      exchange.candles(symbol, interval),
    ]);
    if (!current()) return;
    if (book.status === "fulfilled") set({ book: book.value });
    if (bars.status === "fulfilled") {
      const sample = bars.value.length === 0;
      set({ chart: { key, sample, bars: sample ? sampleBars(symbol, interval) : bars.value } });
    }
  },
}));

function addTrade(bars: Bar[], trade: Trade, ms: number): Bar[] {
  const time = Math.floor(trade.ts / ms) * ms;
  const last = bars.at(-1);
  if (last?.time === time) {
    return [
      ...bars.slice(0, -1),
      {
        ...last,
        high: Math.max(last.high, trade.price),
        low: Math.min(last.low, trade.price),
        close: trade.price,
        volume: last.volume + trade.qty,
      },
    ];
  }
  const { price, qty } = trade;
  return [...bars, { time, open: price, high: price, low: price, close: price, volume: qty }];
}

socket.on("orderbook", ({ market, data }) => {
  if (market === useMarketStore.getState().symbol) useMarketStore.setState({ book: data });
});

let refresh: ReturnType<typeof setTimeout> | undefined;

socket.on("trade", ({ market, data }) => {
  const { symbol, interval, trades, chart } = useMarketStore.getState();
  if (market !== symbol) return;
  useMarketStore.setState({
    trades: [data, ...trades].slice(0, 60),
    chart: chart && {
      ...chart,
      sample: false,
      bars: addTrade(chart.sample ? [] : chart.bars, data, INTERVALS[interval].ms),
    },
  });
  // One order can produce many trades, so refresh the summaries once.
  clearTimeout(refresh);
  refresh = setTimeout(() => {
    useMarketStore.getState().loadTickers();
    useAccountStore.getState().refresh();
  }, 700);
});

let wasConnected = false;
socket.on("status", (connected) => {
  useMarketStore.setState({ connected });
  // Catch up on anything missed while the feed was down.
  if (connected && wasConnected) {
    const { symbol, interval, open } = useMarketStore.getState();
    if (symbol) open(symbol, interval);
  }
  if (connected) wasConnected = true;
});
