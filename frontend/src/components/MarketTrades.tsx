const trades = [
  { price: "148.64", size: "0.182", time: "10:42:08", bull: true  },
  { price: "148.62", size: "1.840", time: "10:42:06", bull: false },
  { price: "148.67", size: "0.420", time: "10:42:03", bull: true  },
  { price: "148.59", size: "2.000", time: "10:42:01", bull: false },
  { price: "148.64", size: "0.062", time: "10:41:58", bull: true  },
  { price: "148.58", size: "0.510", time: "10:41:55", bull: false },
  { price: "148.65", size: "1.200", time: "10:41:52", bull: true  },
  { price: "148.60", size: "0.330", time: "10:41:49", bull: false },
];

export function MarketTrades() {
  return (
    <section className="flex flex-col bg-zinc-900 overflow-hidden">
      {/* Header */}
      <div className="px-3 py-2.5 border-b border-zinc-800 flex-shrink-0">
        <span className="text-xs font-semibold">Recent Trades</span>
      </div>

      {/* Column headers */}
      <div className="grid grid-cols-3 px-3 py-1.5 text-[10px] tracking-wider text-zinc-600 border-b border-zinc-800 flex-shrink-0">
        <span>PRICE</span>
        <span className="text-right">SIZE</span>
        <span className="text-right">TIME</span>
      </div>

      {/* Trade rows */}
      <div className="flex flex-col overflow-y-auto no-scrollbar flex-1">
        {trades.map((t, i) => (
          <div
            key={i}
            className="grid grid-cols-3 px-3 py-[4px] text-[11px] font-mono hover:bg-zinc-800/40 transition-colors"
          >
            <span className={t.bull ? "text-emerald-400 font-medium" : "text-rose-400 font-medium"}>
              {t.price}
            </span>
            <span className="text-zinc-300 text-right">{t.size}</span>
            <span className="text-zinc-600 text-right">{t.time}</span>
          </div>
        ))}
      </div>
    </section>
  );
}