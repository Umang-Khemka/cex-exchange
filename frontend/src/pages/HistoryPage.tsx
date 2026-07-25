import { useState }                               from "react";
import { ArrowUpRight, Plus, X, Filter, Download } from "lucide-react";
import { cn }                                       from "../lib/utils";

type Tab = "all" | "orders" | "fills" | "deposits";

const history = [
  {
    type: "fill",
    icon: <ArrowUpRight size={14} />,
    iconCls: "bg-emerald-500/10 text-emerald-400",
    title: "Bought 0.840 SOL",
    sub:   "SOL/USD · Market order",
    amt:   "+0.840 SOL",
    time:  "Today, 10:42",
    pos:   true,
  },
  {
    type: "deposit",
    icon: <Plus size={14} />,
    iconCls: "bg-indigo-500/10 text-indigo-400",
    title: "INR deposit completed",
    sub:   "Razorpay · #pay_Q8F2",
    amt:   "+$120.00",
    time:  "Yesterday, 16:08",
    pos:   true,
  },
  {
    type: "cancelled",
    icon: <X size={14} />,
    iconCls: "bg-zinc-800 text-zinc-500",
    title: "Sell order cancelled",
    sub:   "BTC/USD · Limit $68,500",
    amt:   "—",
    time:  "Jul 21, 09:15",
    pos:   false,
  },
  {
    type: "fill",
    icon: <ArrowUpRight size={14} />,
    iconCls: "bg-emerald-500/10 text-emerald-400",
    title: "Sold 2.000 SOL",
    sub:   "SOL/USD · Limit $151.20",
    amt:   "+$302.40",
    time:  "Jul 20, 14:30",
    pos:   true,
  },
];

const tabs: [Tab, string][] = [
  ["all",      "All activity"],
  ["orders",   "Orders"],
  ["fills",    "Fills"],
  ["deposits", "Deposits"],
];

export function HistoryPage() {
  const [active, setActive] = useState<Tab>("all");

  const filtered = active === "all"
    ? history
    : history.filter(h => h.type === active.replace("s", ""));

  return (
    <div className="p-6 max-w-3xl flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Activity</h1>
          <p className="text-sm text-zinc-500 mt-1">Every order, fill, and deposit in one place.</p>
        </div>
        <button className="flex items-center gap-2 px-3 py-2 bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-xs font-medium text-zinc-400 hover:text-zinc-200 rounded-lg transition-colors">
          <Download size={13} />
          Export CSV
        </button>
      </div>

      {/* Filter bar */}
      <div className="flex items-center justify-between bg-zinc-900 border border-zinc-800 rounded-xl px-2 py-2">
        <div className="flex gap-0.5">
          {tabs.map(([key, label]) => (
            <button
              key={key}
              onClick={() => setActive(key)}
              className={cn(
                "px-3 py-1.5 text-xs font-medium rounded-lg transition-colors",
                active === key
                  ? "bg-zinc-800 text-zinc-100"
                  : "text-zinc-500 hover:text-zinc-300"
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <button className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-zinc-500 hover:text-zinc-300 transition-colors">
          <Filter size={11} />
          Last 30 days
        </button>
      </div>

      {/* List */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-12 text-center text-sm text-zinc-600">No activity found.</div>
        ) : (
          filtered.map((item, i) => (
            <div
              key={i}
              className={cn(
                "flex items-center gap-3 px-5 py-4 hover:bg-zinc-800/40 transition-colors",
                i < filtered.length - 1 ? "border-b border-zinc-800/60" : ""
              )}
            >
              <div className={cn("w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0", item.iconCls)}>
                {item.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold">{item.title}</div>
                <div className="text-[11px] text-zinc-500 mt-0.5">{item.sub}</div>
              </div>
              <div className={cn("text-sm font-mono font-semibold", item.pos ? "text-emerald-400" : "text-zinc-500")}>
                {item.amt}
              </div>
              <div className="text-[11px] text-zinc-600 whitespace-nowrap ml-2 w-32 text-right">
                {item.time}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}