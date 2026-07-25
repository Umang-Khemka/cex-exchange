import { useState }      from "react";
import { Star, X }       from "lucide-react";
import { TradingChart }  from "../components/TradingChart";
import { OrderBook }     from "../components/OrderBook";
import { OrderForm }     from "../components/OrderForm";
import { MarketTrades }  from "../components/MarketTrades";
import { cn }            from "../lib/utils";

type ActivityTab = "open" | "history" | "fills";

const openOrders = [
  { market: "SOL/USD", type: "Limit", side: "Buy",  price: "$143.20", filled: "0.00 / 4.00 SOL", status: "Open"    },
  { market: "BTC/USD", type: "Limit", side: "Sell", price: "$68,500", filled: "0.01 / 0.05 BTC", status: "Partial" },
];

export function TradePage() {
  const [tab, setTab] = useState<ActivityTab>("open");

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Market header */}
      <div className="flex items-center gap-5 px-4 py-2.5 bg-zinc-900 border-b border-zinc-800 flex-shrink-0 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-2.5 flex-shrink-0">
          <div className="w-8 h-8 rounded-full bg-purple-500/15 border border-purple-500/20 flex items-center justify-center text-purple-400 text-xs font-bold">
            S
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-bold">SOL / USD</span>
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-zinc-800 text-zinc-400">Spot</span>
            </div>
            <span className="text-[11px] text-zinc-500">Solana</span>
          </div>
          <button className="text-zinc-600 hover:text-amber-400 transition-colors ml-1">
            <Star size={13} />
          </button>
        </div>

        <div className="h-7 w-px bg-zinc-800 flex-shrink-0" />

        <div className="flex-shrink-0">
          <div className="text-lg font-bold font-mono text-emerald-400">$148.64</div>
          <div className="text-[11px] text-emerald-400">+4.82% · +$6.82</div>
        </div>

        <div className="h-7 w-px bg-zinc-800 flex-shrink-0" />

        {[
          ["24H HIGH",   "$151.23"],
          ["24H LOW",    "$139.87"],
          ["24H VOLUME", "$24.8M" ],
          ["MARK PRICE", "$148.61"],
        ].map(([label, val]) => (
          <div key={label} className="flex-shrink-0">
            <div className="text-[10px] text-zinc-600 tracking-wider">{label}</div>
            <div className="text-[12px] font-mono font-semibold">{val}</div>
          </div>
        ))}
      </div>

      {/* Trading grid */}
      <div
        className="grid flex-shrink-0 border-b border-zinc-800"
        style={{
          gridTemplateColumns: "1fr 200px 224px 176px",
          height: "340px",
          borderTop: "none",
        }}
      >
        <TradingChart />
        <OrderBook />
        <OrderForm />
        <MarketTrades />
      </div>

      {/* Activity panel */}
      <div className="flex flex-col flex-1 bg-zinc-900 min-h-0 overflow-hidden">
        {/* Tabs */}
        <div className="flex items-center gap-0 px-1 border-b border-zinc-800 flex-shrink-0">
          {([
            ["open",    "Open Orders", openOrders.length],
            ["history", "History",     null],
            ["fills",   "Fills",       null],
          ] as [ActivityTab, string, number | null][]).map(([key, label, count]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={cn(
                "flex items-center gap-2 px-4 py-2.5 text-xs font-medium border-b-2 transition-colors -mb-px",
                tab === key
                  ? "text-zinc-100 border-indigo-500"
                  : "text-zinc-500 border-transparent hover:text-zinc-300"
              )}
            >
              {label}
              {count !== null && (
                <span className="px-1.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-400 text-[10px] font-semibold">
                  {count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Content */}
        {tab === "open" ? (
          <div className="flex-1 overflow-y-auto no-scrollbar">
            {/* Table head */}
            <div className="grid px-4 py-2 text-[10px] font-medium tracking-wider text-zinc-600 border-b border-zinc-800 bg-zinc-950/40"
              style={{ gridTemplateColumns: "120px 80px 60px 100px 160px 90px 40px" }}>
              <span>MARKET</span>
              <span>TYPE</span>
              <span>SIDE</span>
              <span>PRICE</span>
              <span>FILLED</span>
              <span>STATUS</span>
              <span />
            </div>

            {openOrders.map((o, i) => (
              <div
                key={i}
                className="grid items-center px-4 py-2.5 text-xs border-b border-zinc-800/60 hover:bg-zinc-800/30 transition-colors"
                style={{ gridTemplateColumns: "120px 80px 60px 100px 160px 90px 40px" }}
              >
                <span className="font-semibold">{o.market}</span>
                <span className="text-zinc-400">{o.type}</span>
                <span className={o.side === "Buy" ? "text-emerald-400" : "text-rose-400"}>
                  {o.side}
                </span>
                <span className="font-mono">{o.price}</span>
                <span className="text-zinc-400 font-mono text-[11px]">{o.filled}</span>
                <span>
                  <span className={cn(
                    "px-2 py-0.5 rounded text-[10px] font-semibold",
                    o.status === "Open"    ? "bg-indigo-500/10 text-indigo-400" : "",
                    o.status === "Partial" ? "bg-amber-500/10 text-amber-400"   : "",
                  )}>
                    {o.status}
                  </span>
                </span>
                <button className="flex items-center justify-center w-6 h-6 rounded text-zinc-600 hover:text-rose-400 hover:bg-rose-500/10 transition-colors">
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center text-xs text-zinc-600">
            No {tab === "history" ? "order history" : "fills"} yet.
          </div>
        )}
      </div>
    </div>
  );
}