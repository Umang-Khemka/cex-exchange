import { useNavigate }             from "react-router-dom";
import { TrendingUp, TrendingDown, Search } from "lucide-react";

const markets = [
  { icon: "S", sym: "SOL",  pair: "SOL/USD",  name: "Solana",   price: "$148.64",    chg: "+4.82%", vol: "$24.8M",  up: true,  cls: "bg-purple-500/15 text-purple-400"  },
  { icon: "₿", sym: "BTC",  pair: "BTC/USD",  name: "Bitcoin",  price: "$67,382.10", chg: "+1.24%", vol: "$1.21B",  up: true,  cls: "bg-amber-500/15 text-amber-400"    },
  { icon: "E", sym: "ETH",  pair: "ETH/USD",  name: "Ethereum", price: "$3,524.66",  chg: "−0.38%", vol: "$487.2M", up: false, cls: "bg-blue-500/15 text-blue-400"      },
  { icon: "A", sym: "AXIS", pair: "AXIS/USD", name: "Axis",     price: "$2.741",     chg: "−2.06%", vol: "$3.1M",   up: false, cls: "bg-indigo-500/15 text-indigo-400"  },
];

export function MarketsPage() {
  const navigate = useNavigate();

  return (
    <div className="p-6 max-w-5xl flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Markets</h1>
          <p className="text-sm text-zinc-500 mt-1">Live prices across all available spot pairs.</p>
        </div>
        <div className="flex items-center gap-2 bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 w-52 focus-within:border-indigo-500/50 transition-colors">
          <Search size={13} className="text-zinc-600 flex-shrink-0" />
          <input
            placeholder="Search markets…"
            className="bg-transparent text-sm text-zinc-100 placeholder-zinc-600 flex-1 outline-none"
          />
        </div>
      </div>

      {/* Top mover cards */}
      <div className="grid grid-cols-3 gap-3">
        {markets.slice(0, 3).map(m => (
          <div
            key={m.pair}
            onClick={() => navigate("/trade")}
            className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 cursor-pointer hover:border-zinc-700 transition-colors group"
          >
            <div className="flex items-center justify-between mb-3">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${m.cls}`}>
                {m.icon}
              </div>
              <span className={`flex items-center gap-1 text-xs font-semibold ${m.up ? "text-emerald-400" : "text-rose-400"}`}>
                {m.up ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                {m.chg}
              </span>
            </div>
            <div className="text-[11px] text-zinc-500 mb-1">{m.pair}</div>
            <div className="text-xl font-bold font-mono group-hover:text-zinc-100 transition-colors">{m.price}</div>
            <div className="text-[11px] text-zinc-600 mt-1">Vol {m.vol}</div>
          </div>
        ))}
      </div>

      {/* Full table */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        {/* Table head */}
        <div className="grid px-5 py-3 text-[10px] font-medium tracking-wider text-zinc-600 border-b border-zinc-800 bg-zinc-950/40"
          style={{ gridTemplateColumns: "2fr 1fr 1fr 1fr 100px" }}>
          <span>MARKET</span>
          <span className="text-right">LAST PRICE</span>
          <span className="text-right">24H CHANGE</span>
          <span className="text-right">24H VOLUME</span>
          <span />
        </div>

        {markets.map((m, i) => (
          <div
            key={m.pair}
            className={`grid items-center px-5 py-3.5 hover:bg-zinc-800/40 transition-colors ${i < markets.length - 1 ? "border-b border-zinc-800/60" : ""}`}
            style={{ gridTemplateColumns: "2fr 1fr 1fr 1fr 100px" }}
          >
            <div className="flex items-center gap-3">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${m.cls}`}>
                {m.icon}
              </div>
              <div>
                <div className="text-sm font-semibold">{m.pair}</div>
                <div className="text-[11px] text-zinc-500">{m.name}</div>
              </div>
            </div>
            <span className="text-sm font-mono font-medium text-right">{m.price}</span>
            <span className={`flex items-center justify-end gap-1 text-xs font-semibold ${m.up ? "text-emerald-400" : "text-rose-400"}`}>
              {m.up ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
              {m.chg}
            </span>
            <span className="text-xs font-mono text-zinc-400 text-right">{m.vol}</span>
            <div className="flex justify-end">
              <button
                onClick={() => navigate("/trade")}
                className="px-3 py-1 text-xs font-semibold text-indigo-400 bg-indigo-500/10 hover:bg-indigo-500/20 rounded-md transition-colors"
              >
                Trade →
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}