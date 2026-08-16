import { useState, useEffect } from "react";
import type { MarketTrade } from "../types";
import { wsClient } from "../lib/websocket";

interface MarketTradesProps {
  market: string;
  currentPrice: number;
}

export function MarketTrades({ market, currentPrice }: MarketTradesProps) {
  const [trades, setTrades] = useState<MarketTrade[]>([
    { id: "t1", price: currentPrice, qty: 0.182, side: "BUY", ts: Date.now() - 3000 },
    { id: "t2", price: currentPrice - 0.02, qty: 1.84, side: "SELL", ts: Date.now() - 5000 },
    { id: "t3", price: currentPrice + 0.03, qty: 0.42, side: "BUY", ts: Date.now() - 9000 },
    { id: "t4", price: currentPrice - 0.05, qty: 2.0, side: "SELL", ts: Date.now() - 14000 },
    { id: "t5", price: currentPrice, qty: 0.062, side: "BUY", ts: Date.now() - 18000 },
    { id: "t6", price: currentPrice - 0.06, qty: 0.51, side: "SELL", ts: Date.now() - 25000 },
    { id: "t7", price: currentPrice + 0.01, qty: 1.2, side: "BUY", ts: Date.now() - 32000 },
    { id: "t8", price: currentPrice - 0.04, qty: 0.33, side: "SELL", ts: Date.now() - 41000 },
  ]);

  useEffect(() => {
    const unsub = wsClient.onTrade(({ market: m, data }) => {
      if (m.toUpperCase() === market.split("/")[0].toUpperCase()) {
        setTrades((prev) => [data, ...prev.slice(0, 30)]);
      }
    });

    // Simulated trade tape ticks
    const interval = setInterval(() => {
      const isBuy = Math.random() > 0.45;
      const delta = (Math.random() - 0.5) * (currentPrice * 0.001);
      const p = Number((currentPrice + delta).toFixed(2));
      const q = Number((Math.random() * 2.2 + 0.05).toFixed(3));
      const newTrade: MarketTrade = {
        id: `t_${Date.now()}_${Math.random()}`,
        price: p,
        qty: q,
        side: isBuy ? "BUY" : "SELL",
        ts: Date.now(),
      };
      setTrades((prev) => [newTrade, ...prev.slice(0, 25)]);
    }, 2200);

    return () => {
      unsub();
      clearInterval(interval);
    };
  }, [market, currentPrice]);

  const formatTime = (ts: number) => {
    const d = new Date(ts);
    return d.toTimeString().split(" ")[0];
  };

  return (
    <div className="flex flex-col h-full bg-surface border-r border-hairline select-none overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-hairline flex-shrink-0">
        <span className="font-display text-xs font-bold text-bone tracking-wide">TRADES</span>
        <span className="font-tabular text-[10px] text-fog">LIVE</span>
      </div>

      {/* Column Headers with fixed min-widths and clean gutter */}
      <div
        className="grid items-center px-3 py-1.5 text-[10px] font-medium tracking-wider text-fog border-b border-hairline/60 flex-shrink-0 gap-2"
        style={{ gridTemplateColumns: "1fr 48px 52px" }}
      >
        <span>PRICE</span>
        <span className="text-right">SIZE</span>
        <span className="text-right">TIME</span>
      </div>

      {/* Trades List */}
      <div className="flex-1 overflow-y-auto no-scrollbar">
        {trades.map((t) => {
          const isBuy = t.side === "BUY";
          return (
            <div
              key={t.id}
              className="grid items-center px-3 py-[2.5px] text-[11px] font-tabular hover:bg-surface-raised transition-colors gap-2"
              style={{ gridTemplateColumns: "1fr 48px 52px" }}
            >
              <span className={isBuy ? "text-bid font-medium truncate" : "text-ask font-medium truncate"}>
                {isBuy ? "+" : "-"}{t.price.toFixed(2)}
              </span>
              <span className="text-right text-bone/90 font-mono truncate">{t.qty.toFixed(3)}</span>
              <span className="text-right text-fog font-mono text-[10px]">{formatTime(t.ts)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}