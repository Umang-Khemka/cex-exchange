import { useMemo, useState } from "react";
import { Info }              from "lucide-react";
import { cn }                from "../lib/utils";

type Side = "buy" | "sell";
type OType = "Limit" | "Market" | "Stop";

export function OrderForm() {
  const [side,   setSide]   = useState<Side>("buy");
  const [amount, setAmount] = useState("");
  const [price,  setPrice]  = useState("148.64");
  const [type,   setType]   = useState<OType>("Limit");

  const total = useMemo(
    () => ((Number(price) * Number(amount)) || 0).toFixed(2),
    [price, amount]
  );
  const fee = (Number(total) * 0.002).toFixed(4);

  return (
    <section className="flex flex-col bg-zinc-900 border-r border-zinc-800 overflow-y-auto no-scrollbar">
      {/* Buy / Sell tabs */}
      <div className="grid grid-cols-2 border-b border-zinc-800 flex-shrink-0">
        {(["buy", "sell"] as Side[]).map(s => (
          <button
            key={s}
            onClick={() => setSide(s)}
            className={cn(
              "py-2.5 text-xs font-semibold transition-all border-b-2",
              side === s && s === "buy"  ? "text-emerald-400 border-emerald-400 bg-emerald-400/5"  : "",
              side === s && s === "sell" ? "text-rose-400 border-rose-400 bg-rose-400/5"           : "",
              side !== s                 ? "text-zinc-500 border-transparent hover:text-zinc-300"   : ""
            )}
          >
            {s === "buy" ? "Buy SOL" : "Sell SOL"}
          </button>
        ))}
      </div>

      {/* Order type */}
      <div className="flex gap-1 p-2 border-b border-zinc-800 flex-shrink-0">
        {(["Limit", "Market", "Stop"] as OType[]).map(t => (
          <button
            key={t}
            onClick={() => setType(t)}
            className={cn(
              "flex-1 py-1 text-[11px] rounded transition-colors font-medium",
              type === t
                ? "bg-zinc-700 text-zinc-100"
                : "text-zinc-500 hover:text-zinc-300"
            )}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-3 p-3">
        {/* Available */}
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-zinc-500">Available</span>
          <span className="font-mono font-medium">
            {side === "buy" ? "4,201.32 USD" : "12.840 SOL"}
          </span>
        </div>

        {/* Price */}
        {type !== "Market" ? (
          <InputField
            label="Price"
            unit="USD"
            value={price}
            onChange={setPrice}
            type="number"
          />
        ) : (
          <div>
            <label className="text-[10px] font-medium tracking-wider text-zinc-500 uppercase mb-1.5 block">
              Price
            </label>
            <div className="flex items-center bg-zinc-800/60 border border-zinc-700/50 rounded-md px-3 py-2 opacity-50">
              <span className="flex-1 text-[12px] font-mono text-zinc-400">Market price</span>
            </div>
          </div>
        )}

        {/* Amount */}
        <InputField
          label="Amount"
          unit="SOL"
          value={amount}
          onChange={setAmount}
          placeholder="0.000"
          type="number"
        />

        {/* Percentage shortcuts */}
        <div className="grid grid-cols-4 gap-1">
          {[25, 50, 75, 100].map(n => (
            <button
              key={n}
              onClick={() => setAmount((28.27 * n / 100).toFixed(3))}
              className="py-1 text-[10px] font-medium rounded bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-200 border border-zinc-700/50 transition-colors"
            >
              {n === 100 ? "MAX" : `${n}%`}
            </button>
          ))}
        </div>

        {/* Total */}
        <InputField
          label="Total"
          unit="USD"
          value={total}
          readOnly
        />

        {/* Fee */}
        <div className="flex items-center justify-between text-[10px] text-zinc-500 px-0.5">
          <span className="flex items-center gap-1">
            <Info size={10} />
            Est. fee (0.20%)
          </span>
          <span className="font-mono">{fee} USD</span>
        </div>

        {/* Place order */}
        <button
          className={cn(
            "w-full py-2.5 rounded-md text-sm font-bold text-white transition-all active:scale-[0.98]",
            side === "buy"
              ? "bg-emerald-500 hover:bg-emerald-600"
              : "bg-rose-500 hover:bg-rose-600"
          )}
        >
          {side === "buy" ? "Buy SOL" : "Sell SOL"}
        </button>
      </div>
    </section>
  );
}

function InputField({
  label, unit, value, onChange, placeholder, type = "text", readOnly,
}: {
  label:        string;
  unit:         string;
  value:        string;
  onChange?:    (v: string) => void;
  placeholder?: string;
  type?:        string;
  readOnly?:    boolean;
}) {
  return (
    <div>
      <label className="text-[10px] font-medium tracking-wider text-zinc-500 uppercase mb-1.5 block">
        {label}
      </label>
      <div className="flex items-center bg-zinc-800/60 border border-zinc-700/50 rounded-md px-3 py-2 focus-within:border-indigo-500/50 transition-colors">
        <input
          type={type}
          value={value}
          onChange={e => onChange?.(e.target.value)}
          placeholder={placeholder ?? "0.00"}
          readOnly={readOnly}
          className={cn(
            "flex-1 bg-transparent text-[12px] font-mono text-zinc-100 placeholder-zinc-600",
            readOnly ? "cursor-default" : ""
          )}
        />
        <span className="text-[10px] font-bold text-zinc-500 ml-2 tracking-wider">{unit}</span>
      </div>
    </div>
  );
}