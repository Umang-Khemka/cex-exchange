import { useState } from "react";
import { formatPrice, formatQty } from "../lib/format";
import { useAccountStore } from "../store/accountStore";
import { useMarketStore } from "../store/marketStore";
import { useUiStore } from "../store/uiStore";
import type { BookLevel, Market } from "../types";

/** Merges orders at the same price and adds the running total used by the depth bars. */
function toRows(levels: BookLevel[]) {
  const byPrice = new Map<number, number>();
  for (const { price, qty } of levels) byPrice.set(price, (byPrice.get(price) ?? 0) + qty);
  const rows: { price: number; qty: number; total: number }[] = [];
  for (const [price, qty] of byPrice) rows.push({ price, qty, total: (rows.at(-1)?.total ?? 0) + qty });
  return rows.slice(0, 15);
}

export function OrderBook({ market }: { market: Market }) {
  const [tab, setTab] = useState<"book" | "trades">("book");
  return (
    <section aria-label="Order book and trades" className="panel flex h-full min-h-0 flex-col">
      <div role="tablist" className="flex shrink-0 gap-0.5 p-2.5 pb-1">
        <button role="tab" aria-selected={tab === "book"} className="tab" onClick={() => setTab("book")}>Order book</button>
        <button role="tab" aria-selected={tab === "trades"} className="tab" onClick={() => setTab("trades")}>Trades</button>
      </div>
      <Head market={market} last={tab === "book" ? "Total" : "Time"} />
      {tab === "book" ? <Book market={market} /> : <Trades />}
    </section>
  );
}

function Head({ market, last }: { market: Market; last: string }) {
  return (
    <div className="flex shrink-0 px-4 py-1.5 text-dim">
      <span className="flex-1">Price ({market.quoteAsset})</span>
      <span className="w-20 text-right">{market.baseAsset}</span>
      <span className="w-20 text-right">{last}</span>
    </div>
  );
}

function Book({ market }: { market: Market }) {
  const book = useMarketStore((s) => s.book);
  const editDraft = useUiStore((s) => s.editDraft);
  const orders = useAccountStore((s) => s.openOrders);
  if (!book) return null;
  const mine = new Set(orders.filter((o) => o.market === market.symbol).map((o) => `${o.side}${o.price}`));

  const asks = toRows(book.asks);
  const bids = toRows(book.bids);
  if (!asks.length && !bids.length) {
    return (
      <div className="flex flex-col items-start gap-3 px-4 py-2">
        <p className="text-dim">Nobody is buying or selling {market.baseAsset} yet. Set a price to be the first.</p>
        <button
          className="btn btn-soft"
          onClick={() => {
            useUiStore.getState().set({ mobileView: "trade" });
            editDraft(market.symbol, { type: "LIMIT" });
            requestAnimationFrame(() => document.getElementById("ticket-price")?.focus());
          }}
        >
          Set a price
        </button>
      </div>
    );
  }

  const deepest = Math.max(asks.at(-1)?.total ?? 0, bids.at(-1)?.total ?? 0);
  const spread = asks.length && bids.length ? asks[0].price - bids[0].price : null;

  const row = (level: (typeof asks)[number], tone: "up" | "down") => (
    <button
      key={level.price}
      title="Use this price"
      onClick={() => editDraft(market.symbol, { type: "LIMIT", price: String(level.price) })}
      className="relative flex h-6 w-full shrink-0 items-center px-4 hover:bg-raised"
    >
      <span
        className={`absolute inset-y-0 right-0 ${tone === "up" ? "bg-up/15" : "bg-down/15"}`}
        style={{ width: `${(level.total / deepest) * 100}%` }}
      />
      <span className={`relative flex-1 text-left ${tone === "up" ? "text-up" : "text-down"}`}>
        {formatPrice(level.price)}
        {mine.has(`${tone === "up" ? "BUY" : "SELL"}${level.price}`) && (
          <span className="ml-2 rounded-sm bg-raised px-1.5 py-px text-[11px] text-ink">You</span>
        )}
      </span>
      <span className="relative w-20 text-right">{formatQty(level.qty, 4)}</span>
      <span className="relative w-20 text-right text-dim">{formatQty(level.total, 4)}</span>
    </button>
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* column-reverse keeps the best ask next to the spread when space is short */}
      <div className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto [scrollbar-width:none]">{asks.map((l) => row(l, "down"))}</div>
      <div className="flex shrink-0 items-baseline justify-between px-4 py-2">
        <span className="text-xl font-semibold tracking-tight">{formatPrice(book.lastTradedPrice)}</span>
        <span className="text-dim">{spread != null ? `Spread ${formatPrice(spread)}` : asks.length ? "No buyers yet" : "No sellers yet"}</span>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto [scrollbar-width:none]">{bids.map((l) => row(l, "up"))}</div>
    </div>
  );
}

function Trades() {
  const trades = useMarketStore((s) => s.trades);
  if (!trades.length) return <p className="px-4 py-2 text-dim">Trades appear here as they happen.</p>;
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      {trades.map((t, i) => (
        <div key={trades.length - i} className="flex h-6 items-center px-4">
          <span className={`flex-1 ${t.side === "BUY" ? "text-up" : "text-down"}`}>{formatPrice(t.price)}</span>
          <span className="w-20 text-right">{formatQty(t.qty, 4)}</span>
          <span className="w-20 text-right text-dim">{new Date(t.ts).toLocaleTimeString([], { hour12: false })}</span>
        </div>
      ))}
    </div>
  );
}
