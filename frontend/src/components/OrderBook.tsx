import { useState, useEffect } from "react";
import type { Orderbook, OrderbookLevel } from "../types";
import { api } from "../lib/api";
import { wsClient } from "../lib/websocket";

interface OrderBookProps {
  market: string;
  onSelectPrice?: (price: number) => void;
  onSelectQty?: (qty: number) => void;
}

export function OrderBook({ market, onSelectPrice, onSelectQty }: OrderBookProps) {
  const [orderbook, setOrderbook] = useState<Orderbook>({
    bids: [],
    asks: [],
    lastTradedPrice: 148.64,
  });

  useEffect(() => {
    let isMounted = true;
    api.getOrderbook(market).then((data) => {
      if (isMounted) setOrderbook(data);
    });

    const unsub = wsClient.onOrderbook(({ market: m, data }) => {
      if (m.toUpperCase() === market.split("/")[0].toUpperCase()) {
        let askCum = 0;
        const asks = (data.asks || []).map((a) => {
          askCum += Number(a.qty);
          return { ...a, total: askCum };
        });
        let bidCum = 0;
        const bids = (data.bids || []).map((b) => {
          bidCum += Number(b.qty);
          return { ...b, total: bidCum };
        });
        const maxTotal = Math.max(askCum, bidCum) || 1;
        setOrderbook({
          asks: asks.map((a) => ({ ...a, depth: Math.round((a.total / maxTotal) * 100) })),
          bids: bids.map((b) => ({ ...b, depth: Math.round((b.total / maxTotal) * 100) })),
          lastTradedPrice: data.lastTradedPrice ?? 148.64,
        });
      }
    });

    // Sub-second minor depth jitter simulation for authentic trading terminal feel when simulated
    const jitterInterval = setInterval(() => {
      setOrderbook((prev) => {
        if (!prev.asks.length || !prev.bids.length) return prev;
        const bestAsk = prev.asks[0]?.price || 148.65;
        const bestBid = prev.bids[0]?.price || 148.63;
        const mid = Number(((bestAsk + bestBid) / 2).toFixed(2));
        return { ...prev, lastTradedPrice: mid };
      });
    }, 3000);

    return () => {
      isMounted = false;
      unsub();
      clearInterval(jitterInterval);
    };
  }, [market]);

  const bestAsk = orderbook.asks[0]?.price;
  const bestBid = orderbook.bids[0]?.price;
  const spread = bestAsk && bestBid ? Number((bestAsk - bestBid).toFixed(2)) : 0.05;
  const spreadPct = bestBid && spread ? ((spread / bestBid) * 100).toFixed(3) : "0.034";

  // Reverse asks so lowest ask is at bottom next to the spread
  const displayedAsks = [...orderbook.asks].slice(0, 10).reverse();
  const displayedBids = orderbook.bids.slice(0, 10);

  return (
    <div className="flex flex-col h-full bg-surface border-r border-hairline select-none overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-hairline flex-shrink-0">
        <span className="font-display text-xs font-bold text-bone tracking-wide">ORDERBOOK</span>
        <span className="font-tabular text-[10px] text-fog">0.01 USD</span>
      </div>

      {/* Column Headers */}
      <div className="grid grid-cols-3 px-3 py-1.5 text-[10px] font-medium tracking-wider text-fog border-b border-hairline/60 flex-shrink-0">
        <span>PRICE (USD)</span>
        <span className="text-right">SIZE</span>
        <span className="text-right">TOTAL</span>
      </div>

      {/* Asks (Sell Orders) */}
      <div className="flex-1 flex flex-col justify-end overflow-hidden py-1">
        {displayedAsks.map((a: OrderbookLevel, i) => (
          <div
            key={i}
            onClick={() => {
              onSelectPrice?.(a.price);
              onSelectQty?.(a.qty);
            }}
            className="group relative grid grid-cols-3 px-3 py-[3px] text-[11px] font-tabular cursor-pointer hover:bg-surface-raised transition-colors"
          >
            {/* Depth bar fill from right in prominent translucent ask */}
            <div
              className="absolute inset-y-0 right-0 bg-ask/25 pointer-events-none transition-all duration-150"
              style={{ width: `${Math.max(4, a.depth || 15)}%` }}
            />
            <span className="relative text-ask font-medium">{a.price.toFixed(2)}</span>
            <span className="relative text-right text-bone/90">{a.qty.toFixed(3)}</span>
            <span className="relative text-right text-fog">{(a.total || a.qty).toFixed(3)}</span>
          </div>
        ))}
      </div>

      {/* Mid Market Spread Bar */}
      <div className="flex items-center justify-between px-3 py-2 border-y border-hairline bg-void flex-shrink-0">
        <div className="flex items-center gap-2">
          <span className="font-tabular text-sm font-bold text-bid">
            {orderbook.lastTradedPrice?.toFixed(2) || "148.64"}
          </span>
          <span className="text-[10px] font-tabular text-fog">USD</span>
        </div>
        <div className="text-[10px] font-tabular text-fog">
          Spread <span className="text-bone font-medium">{spread}</span> ({spreadPct}%)
        </div>
      </div>

      {/* Bids (Buy Orders) */}
      <div className="flex-1 overflow-hidden py-1">
        {displayedBids.map((b: OrderbookLevel, i) => (
          <div
            key={i}
            onClick={() => {
              onSelectPrice?.(b.price);
              onSelectQty?.(b.qty);
            }}
            className="group relative grid grid-cols-3 px-3 py-[3px] text-[11px] font-tabular cursor-pointer hover:bg-surface-raised transition-colors"
          >
            {/* Depth bar fill from right in prominent translucent bid */}
            <div
              className="absolute inset-y-0 right-0 bg-bid/25 pointer-events-none transition-all duration-150"
              style={{ width: `${Math.max(4, b.depth || 15)}%` }}
            />
            <span className="relative text-bid font-medium">{b.price.toFixed(2)}</span>
            <span className="relative text-right text-bone/90">{b.qty.toFixed(3)}</span>
            <span className="relative text-right text-fog">{(b.total || b.qty).toFixed(3)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}