import { useNavigate }                           from "react-router-dom";
import { Plus, ArrowUpRight, ArrowDownLeft, MoreHorizontal } from "lucide-react";

const balances = [
  { icon: "$", sym: "USD",  name: "US Dollar", qty: "4,201.32", val: "$4,201.32", cls: "bg-emerald-500/15 text-emerald-400", pct: 68.8, barCls: "bg-emerald-500" },
  { icon: "S", sym: "SOL",  name: "Solana",    qty: "12.840",   val: "$1,908.15", cls: "bg-purple-500/15 text-purple-400",  pct: 31.2, barCls: "bg-purple-500"  },
  { icon: "₿", sym: "BTC",  name: "Bitcoin",   qty: "0.000",    val: "$0.00",     cls: "bg-amber-500/15 text-amber-400",   pct: 0,    barCls: "bg-amber-500"   },
];

export function WalletPage() {
  const navigate = useNavigate();

  return (
    <div className="p-6 max-w-4xl flex flex-col gap-6">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold tracking-tight">Wallet</h1>
        <p className="text-sm text-zinc-500 mt-1">Your balances and deposit history.</p>
      </div>

      {/* Portfolio card */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex items-center justify-between gap-6">
        <div>
          <div className="text-[10px] font-semibold tracking-widest text-zinc-500 mb-2">
            TOTAL PORTFOLIO VALUE
          </div>
          <div className="text-3xl font-bold font-mono tracking-tight">$6,108.70</div>
          <div className="flex items-center gap-1.5 text-sm text-emerald-400 mt-1.5">
            <ArrowUpRight size={14} />
            +$281.42 this week
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate("/auth")}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-semibold rounded-lg transition-colors"
          >
            <Plus size={13} /> Add funds
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold rounded-lg border border-zinc-700 transition-colors">
            <ArrowUpRight size={13} /> Send
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-semibold rounded-lg border border-zinc-700 transition-colors">
            <ArrowDownLeft size={13} /> Receive
          </button>
        </div>
      </div>

      {/* Allocation bar */}
      <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden flex">
        <div className="h-full bg-emerald-500 transition-all" style={{ width: "68.8%" }} />
        <div className="h-full bg-purple-500 transition-all" style={{ width: "31.2%" }} />
      </div>

      {/* Balance table */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        <div
          className="grid px-5 py-3 text-[10px] font-medium tracking-wider text-zinc-600 border-b border-zinc-800 bg-zinc-950/40"
          style={{ gridTemplateColumns: "2fr 1fr 1fr 140px 40px" }}
        >
          <span>ASSET</span>
          <span className="text-right">BALANCE</span>
          <span className="text-right">VALUE</span>
          <span className="text-right">ALLOCATION</span>
          <span />
        </div>

        {balances.map((b, i) => (
          <div
            key={b.sym}
            className={`grid items-center px-5 py-4 hover:bg-zinc-800/40 transition-colors ${i < balances.length - 1 ? "border-b border-zinc-800/60" : ""}`}
            style={{ gridTemplateColumns: "2fr 1fr 1fr 140px 40px" }}
          >
            <div className="flex items-center gap-3">
              <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold ${b.cls}`}>
                {b.icon}
              </div>
              <div>
                <div className="text-sm font-semibold">{b.sym}</div>
                <div className="text-[11px] text-zinc-500">{b.name}</div>
              </div>
            </div>
            <span className="text-sm font-mono text-right">{b.qty}</span>
            <span className="text-sm font-mono font-semibold text-right">{b.val}</span>
            <div className="flex items-center gap-2 justify-end">
              <div className="w-16 h-1 bg-zinc-800 rounded-full overflow-hidden">
                <div className={`h-full ${b.barCls} rounded-full`} style={{ width: `${b.pct}%` }} />
              </div>
              <span className="text-[11px] text-zinc-400 w-8 text-right">{b.pct}%</span>
            </div>
            <div className="flex justify-end">
              <button className="flex items-center justify-center w-7 h-7 rounded-md text-zinc-600 hover:text-zinc-300 hover:bg-zinc-800 transition-colors">
                <MoreHorizontal size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Deposit CTA */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex items-center justify-between gap-6">
        <div>
          <div className="text-[10px] font-semibold tracking-widest text-indigo-400 mb-2">
            FUND YOUR ACCOUNT
          </div>
          <h3 className="text-base font-bold mb-1">Deposit INR via Razorpay</h3>
          <p className="text-xs text-zinc-500">
            Funds are converted to USD at the live rate after payment confirmation.
          </p>
        </div>
        <button
          onClick={() => navigate("/auth")}
          className="flex-shrink-0 px-5 py-2.5 bg-indigo-500 hover:bg-indigo-600 text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
        >
          Make a deposit →
        </button>
      </div>
    </div>
  );
}