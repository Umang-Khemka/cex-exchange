import { useState } from "react";
import { cn }       from "../lib/utils";

const candles = [
  [36,222,190,232,177],[63,204,213,220,185],[90,217,182,226,166],
  [117,179,161,193,146],[144,165,178,188,151],[171,177,140,190,128],
  [198,141,154,165,122],[225,155,125,171,110],[252,128,118,143,99],
  [279,120,142,151,105],[306,143,109,157,91],[333,111,91,125,73],
  [360,92,117,128,80],[387,115,78,131,66],[414,81,61,100,44],
  [441,63,82,94,50],[468,81,46,97,29],[495,49,34,66,19],
  [522,35,55,75,25],[549,56,18,69,4],
] as const;

const TFS = ["5m", "15m", "1H", "4H", "1D"] as const;
type TF   = typeof TFS[number];

function Chart() {
  return (
    <div className="flex flex-1 min-h-0 px-1 py-2 gap-1">
      {/* Price scale */}
      <div className="flex flex-col justify-between text-[10px] font-mono text-zinc-600 pr-2 pb-5 min-w-[42px] text-right select-none">
        {["152.00","150.00","148.00","146.00","144.00"].map(p => (
          <span key={p}>{p}</span>
        ))}
      </div>

      {/* SVG canvas */}
      <div className="flex flex-col flex-1 min-w-0">
        <svg
          viewBox="0 0 600 260"
          className="flex-1 w-full"
          preserveAspectRatio="none"
          aria-label="SOL/USD candlestick chart"
        >
          {/* Grid lines */}
          {[25, 85, 145, 205, 260].map(y => (
            <line key={y} x1="0" x2="600" y1={y} y2={y} stroke="#27272a" strokeWidth="0.5" />
          ))}

          {/* Candles */}
          {candles.map(([x, open, close, high, low], i) => {
            const bull = close < open;
            const color = bull ? "#34d399" : "#f43f5e";
            return (
              <g key={i}>
                <line x1={x} x2={x} y1={high} y2={low} stroke={color} strokeWidth="1" />
                <rect
                  x={x - 6}
                  y={Math.min(open, close)}
                  width={12}
                  height={Math.max(2, Math.abs(close - open))}
                  rx="1"
                  fill={color}
                  fillOpacity={bull ? 0.9 : 0.85}
                />
              </g>
            );
          })}

          {/* Last price line */}
          <line x1="0" x2="600" y1="55" y2="55" stroke="#6366f1" strokeWidth="0.8" strokeDasharray="4 3" />
          <rect x="549" y="44" width="51" height="19" rx="3" fill="#6366f1" />
          <text x="553" y="57" fill="white" fontSize="9" fontFamily="monospace" fontWeight="600">148.64</text>
        </svg>

        {/* Time axis */}
        <div className="flex justify-between pt-1 text-[10px] font-mono text-zinc-600 select-none">
          {["07:00","09:00","11:00","13:00","15:00"].map(t => (
            <span key={t}>{t}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

export function TradingChart() {
  const [tf, setTf] = useState<TF>("1H");

  return (
    <section className="flex flex-col bg-zinc-900 border-r border-zinc-800 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-zinc-800 flex-shrink-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold">SOL / USD</span>
          <span className="text-[10px] font-semibold text-emerald-400 tracking-wider">● LIVE</span>
        </div>
        <div className="flex gap-0.5">
          {TFS.map(t => (
            <button
              key={t}
              onClick={() => setTf(t)}
              className={cn(
                "px-2 py-0.5 rounded text-[11px] font-medium transition-colors",
                tf === t
                  ? "bg-indigo-500/15 text-indigo-400"
                  : "text-zinc-500 hover:text-zinc-300"
              )}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* OHLC */}
      <div className="flex gap-4 px-3.5 py-1.5 border-b border-zinc-800 text-[11px] font-mono flex-shrink-0">
        <span className="text-zinc-500">O <span className="text-zinc-200">144.28</span></span>
        <span className="text-zinc-500">H <span className="text-emerald-400">151.23</span></span>
        <span className="text-zinc-500">L <span className="text-rose-400">143.90</span></span>
        <span className="text-zinc-500">C <span className="text-emerald-400 font-semibold">148.64</span></span>
        <span className="text-zinc-600 ml-auto">{tf} · Coinlattice</span>
      </div>

      <Chart />
    </section>
  );
}