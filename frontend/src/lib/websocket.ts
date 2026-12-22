import type { Orderbook, Ticker, Trade } from "../types";

interface Events {
  orderbook: { market: string; data: Orderbook };
  trade: { market: string; data: Trade };
  ticker: { market: string; data: Ticker };
  status: boolean;
  /** The signed-in user's orders, fills or balances were updated. */
  account: null;
}

type Listeners = { [K in keyof Events]: Set<(event: Events[K]) => void> };

/** Live market feed. Reconnects on its own and re-subscribes to the current market. */
class MarketSocket {
  private ws: WebSocket | null = null;
  private market: string | null = null;
  private attempts = 0;
  private listeners: Listeners = { orderbook: new Set(), trade: new Set(), ticker: new Set(), status: new Set(), account: new Set() };

  watch(market: string) {
    if (market === this.market) return;
    if (this.market) this.send({ type: "unsubscribe_market", market: this.market });
    this.market = market;
    if (!this.ws) this.connect();
    else this.send({ type: "subscribe_market", market });
  }

  /** Opens a fresh connection, for when the user signs in or out. */
  reconnect() {
    if (!this.ws || this.ws.readyState === WebSocket.CLOSED) return; // already retrying
    this.ws.onclose = null;
    this.ws.onopen = null;
    this.ws.onmessage = null;
    this.ws.close();
    this.connect();
  }

  on<K extends keyof Events>(event: K, listener: (event: Events[K]) => void) {
    this.listeners[event].add(listener);
    return () => {
      this.listeners[event].delete(listener);
    };
  }

  private emit<K extends keyof Events>(event: K, payload: Events[K]) {
    this.listeners[event].forEach((listener) => listener(payload));
  }

  private send(message: object) {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(message));
  }

  private connect() {
    const scheme = location.protocol === "https:" ? "wss" : "ws";
    const ws = new WebSocket(`${scheme}://${location.host}/ws`);
    this.ws = ws;

    ws.onopen = () => {
      this.attempts = 0;
      this.send({ type: "subscribe_market", market: this.market });
      this.emit("status", true);
    };
    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.type === "orderbook" || message.type === "trade" || message.type === "ticker") {
        this.emit(message.type, { market: message.market, data: message.data });
      } else if (message.type === "account") {
        this.emit("account", null);
      }
    };
    ws.onclose = () => {
      this.emit("status", false);
      setTimeout(() => this.connect(), Math.min(1000 * 2 ** this.attempts++, 15_000));
    };
  }
}

export const socket = new MarketSocket();
