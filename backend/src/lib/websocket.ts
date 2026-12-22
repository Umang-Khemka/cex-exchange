import { WebSocketServer, WebSocket } from "ws";
import type { Server } from "http";
import { readSession } from "./session.js";

class WebSocketManager {
  private wss:        WebSocketServer | null        = null;
  private marketSubs: Map<string, Set<WebSocket>>   = new Map();
  private userSockets: Map<number, Set<WebSocket>>  = new Map(); // one per open tab

  private sessionEnds: WeakMap<WebSocket, number>   = new WeakMap();

  init(server: Server) {
    this.wss = new WebSocketServer({ server });

    this.wss.on("connection", (ws, req) => {
      // The user comes from the signed session cookie, never from a message.
      const session = readSession(req.headers.cookie);
      if (session) this.addUserSocket(session.userId, session.expiresAt, ws);
      console.log("🔌 Client connected");

      ws.on("message", (raw) => {
        try {
          const msg = JSON.parse(raw.toString());
          this.handleMessage(ws, msg);
        } catch {
          ws.send(JSON.stringify({ type: "error", message: "Invalid JSON" }));
        }
      });

      ws.on("close", () => {
        this.removeClient(ws);
        console.log("🔌 Client disconnected");
      });

      ws.send(JSON.stringify({ type: "connected", message: "Welcome to CEX" }));
    });
  }

  private handleMessage(ws: WebSocket, msg: any) {
    switch (msg.type) {
      case "subscribe_market": {
        const market = msg.market as string;
        if (!this.marketSubs.has(market)) {
          this.marketSubs.set(market, new Set());
        }
        this.marketSubs.get(market)!.add(ws);
        ws.send(JSON.stringify({ type: "subscribed", market }));
        break;
      }

      case "unsubscribe_market": {
        const market = msg.market as string;
        this.marketSubs.get(market)?.delete(ws);
        ws.send(JSON.stringify({ type: "unsubscribed", market }));
        break;
      }

      default:
        ws.send(JSON.stringify({ type: "error", message: "Unknown message type" }));
    }
  }

  private removeClient(ws: WebSocket) {
    this.marketSubs.forEach((clients) => clients.delete(ws));
    this.userSockets.forEach((sockets, userId) => {
      if (sockets.delete(ws) && sockets.size === 0) this.userSockets.delete(userId);
    });
  }

  private addUserSocket(userId: number, expiresAt: number, ws: WebSocket) {
    if (!this.userSockets.has(userId)) this.userSockets.set(userId, new Set());
    this.userSockets.get(userId)!.add(ws);
    this.sessionEnds.set(ws, expiresAt);
  }

  // ── Broadcast methods ──────────────────────────

  broadcastOrderbook(market: string, data: any) {
    const clients = this.marketSubs.get(market);
    if (!clients) return;
    const msg = JSON.stringify({ type: "orderbook", market, data });
    clients.forEach((ws) => {
      if (ws.readyState === WebSocket.OPEN) ws.send(msg);
    });
  }

  broadcastTrade(market: string, data: any) {
    const clients = this.marketSubs.get(market);
    if (!clients) return;
    const msg = JSON.stringify({ type: "trade", market, data });
    clients.forEach((ws) => {
      if (ws.readyState === WebSocket.OPEN) ws.send(msg);
    });
  }

  hasClients() {
    return (this.wss?.clients.size ?? 0) > 0;
  }

  /** Goes to every page, because the market list shows all markets at once. */
  broadcastTicker(market: string, data: any) {
    const msg = JSON.stringify({ type: "ticker", market, data });
    this.wss?.clients.forEach((ws) => {
      if (ws.readyState === WebSocket.OPEN) ws.send(msg);
    });
  }

  /** Tells a user's open tabs that their orders, fills or balances changed. */
  sendAccountUpdate(userId: number) {
    this.userSockets.get(userId)?.forEach((ws) => {
      const active = (this.sessionEnds.get(ws) ?? 0) > Date.now();
      if (active && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: "account" }));
    });
  }
}

export const wsManager = new WebSocketManager();