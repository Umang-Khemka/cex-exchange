import { SlidersHorizontal } from "lucide-react";

const asks = [
  { price: "149.14", size: "3.260", total: "485.91", depth: 50 },
  { price: "149.05", size: "0.840", total: "125.25", depth: 40 },
  { price: "148.92", size: "6.120", total: "911.49", depth: 70 },
  { price: "148.81", size: "2.700", total: "401.79", depth: 35 },
  { price: "148.72", size: "1.540", total: "229.01", depth: 25 },
];

const bids = [
  { price: "148.57", size: "3.260", total: "485.91", depth: 65 },
  { price: "148.43", size: "0.840", total: "125.25", depth: 20 },
  { price: "148.29", size: "6.120", total: "911.49", depth: 80 },
  { price: "148.15", size: "2.700", total: "401.79", depth: 45 },
  { price: "148.01", size: "1.540", total: "229.01", depth: 30 },
];

function BookRow({
  price, size, total, depth, side,
}: {
  price: string; size: string; total: string; depth: number; side: "ask" | "bid";
}) {
  const isAsk = side === "ask";
  return (
    <div className="relative flex items-center px-3 py-[3px] hover:bg-zinc-800/50 transition-colors cursor-pointer group">
      {/* Depth fill */}
      <div
        className={`absolute inset-y-0 ${isAsk ? "right-0" : "left-0"} opacity-[0.07]`}
        style={{
          width: `${depth}%`,
          background: isAsk ? "#f43f5e" : "#34d399",
        }}
      />
      <div className="relative grid grid-cols-3 w-full text-[11px] font-mono">
        <span className={isAsk ? "text-rose-400 font-medium" : "text-emerald-400 font-medium"}>
          {price}
        </span>
        <span className="text-zinc-300 text-right">{size}</span>
        <span className="text-zinc-500 text-right">{total}</span>
      </div>
    </div>
  );
}

export function OrderBook() {
  return (
    <section className="flex flex-col bg-zinc-900 border-r border-zinc-800 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-zinc-800 flex-shrink-0">
        <span className="text-xs font-semibold">Order Book</span>
        <button className="flex items-center gap-1.5 text-[11px] text-zinc-500 hover:text-zinc-300 transition-colors px-1.5 py-0.5 rounded hover:bg-zinc-800">
          <SlidersHorizontal size={11} />
          0.01
        </button>
      </div>

      {/* Column headers */}
      <div className="grid grid-cols-3 px-3 py-1.5 text-[10px] font-medium tracking-wider text-zinc-600 border-b border-zinc-800 flex-shrink-0">
        <span>PRICE</span>
        <span className="text-right">SIZE</span>
        <span className="text-right">TOTAL</span>
      </div>

      {/* Asks */}
      <div className="flex flex-col-reverse flex-1 overflow-hidden">
        {asks.map((row, i) => (
          <BookRow key={i} {...row} side="ask" />
        ))}
      </div>

      {/* Spread */}
      <div className="flex items-center justify-between px-3 py-2 bg-zinc-800/40 border-y border-zinc-800 flex-shrink-0">
        <span className="text-sm font-bold font-mono">148.64</span>
        <span className="text-[10px] text-zinc-500 font-mono">≈ $148.64</span>
        <span className="text-xs text-emerald-400 font-semibold">↑</span>
      </div>

      {/* Bids */}
      <div className="flex flex-col flex-1 overflow-hidden">
        {bids.map((row, i) => (
          <BookRow key={i} {...row} side="bid" />
        ))}
      </div>
    </section>
  );
}