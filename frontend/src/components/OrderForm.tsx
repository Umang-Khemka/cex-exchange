import { useState, useEffect } from "react";
import { cn } from "../lib/utils";
import type { OrderSide, OrderType, BalancesMap } from "../types";
import { api } from "../lib/api";
import { Zap } from "lucide-react";

interface OrderFormProps {
  market: string;
  currentPrice: number;
  initialPrice?: number;
  initialQty?: number;
  onOrderPlaced?: () => void;
}

export function OrderForm({
  market,
  currentPrice,
  initialPrice,
  initialQty,
  onOrderPlaced,
}: OrderFormProps) {
  const [side, setSide] = useState<OrderSide>("BUY");
  const [type, setType] = useState<OrderType>("LIMIT");
  const [price, setPrice] = useState<string>(currentPrice.toString());
  const [qty, setQty] = useState<string>("");
  const [balances, setBalances] = useState<BalancesMap>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pulseActive, setPulseActive] = useState(false);
  const [executionMs, setExecutionMs] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [baseAsset, quoteAsset] = market.split("/");

  useEffect(() => {
    if (initialPrice) setPrice(initialPrice.toString());
  }, [initialPrice]);

  useEffect(() => {
    if (initialQty) setQty(initialQty.toString());
  }, [initialQty]);

  useEffect(() => {
    if (!price || price === "0") {
      setPrice(currentPrice.toString());
    }
  }, [currentPrice]);

  useEffect(() => {
    let isMounted = true;
    api.getBalances().then((b) => {
      if (isMounted) setBalances(b);
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const availableBase = balances[baseAsset]?.available ?? 0;
  const availableQuote = balances[quoteAsset]?.available ?? 0;
  const available = side === "BUY" ? availableQuote : availableBase;
  const availableUnit = side === "BUY" ? quoteAsset : baseAsset;

  const numericPrice = type === "MARKET" ? currentPrice : parseFloat(price) || 0;
  const numericQty = parseFloat(qty) || 0;
  const estTotal = (numericPrice * numericQty).toFixed(2);

  const handlePercentage = (pct: number) => {
    if (side === "BUY") {
      if (numericPrice > 0) {
        const maxSpend = availableQuote * (pct / 100);
        const calculatedQty = maxSpend / numericPrice;
        setQty(calculatedQty.toFixed(3));
      }
    } else {
      const calculatedQty = availableBase * (pct / 100);
      setQty(calculatedQty.toFixed(3));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (numericQty <= 0) {
      setErrorMessage("Please enter an amount");
      return;
    }

    if (type === "LIMIT" && numericPrice <= 0) {
      setErrorMessage("Please enter a valid limit price");
      return;
    }

    const required = side === "BUY" ? numericQty * numericPrice : numericQty;
    if (required > available) {
      setErrorMessage(`Insufficient ${availableUnit} available balance`);
      return;
    }

    setIsSubmitting(true);
    setPulseActive(true);

    try {
      const res = await api.placeOrder({
        market,
        price: type === "LIMIT" ? numericPrice : undefined,
        qty: numericQty,
        type,
        side,
      });

      // Show real measured execution latency
      setExecutionMs(res.latencyMs);

      // Refresh balances
      const updatedBalances = await api.getBalances();
      setBalances(updatedBalances);

      onOrderPlaced?.();

      // Clear latency notification after 2.8s
      setTimeout(() => {
        setExecutionMs(null);
      }, 2800);
    } catch {
      setErrorMessage("Order rejected by matching engine");
    } finally {
      setIsSubmitting(false);
      setTimeout(() => setPulseActive(false), 600);
    }
  };

  return (
    <div className="relative flex flex-col h-full bg-surface border-r border-hairline select-none overflow-hidden">
      {/* Execution Pulse Edge Animation */}
      {pulseActive && (
        <div className="absolute inset-x-0 top-0 h-[2px] overflow-hidden pointer-events-none z-30">
          <div className="animate-pulse-sweep" />
        </div>
      )}

      {/* Header / Two-State Buy & Sell Toggle */}
      <div className="grid grid-cols-2 p-1 border-b border-hairline bg-void gap-1 flex-shrink-0">
        <button
          type="button"
          onClick={() => {
            setSide("BUY");
            setErrorMessage(null);
          }}
          className={cn(
            "py-2 text-xs font-bold tracking-wider rounded transition-colors focus-visible:ring-1 focus-visible:ring-signal",
            side === "BUY"
              ? "bg-bid text-void font-bold shadow-sm"
              : "text-fog hover:text-bone hover:bg-surface"
          )}
        >
          BUY {baseAsset}
        </button>
        <button
          type="button"
          onClick={() => {
            setSide("SELL");
            setErrorMessage(null);
          }}
          className={cn(
            "py-2 text-xs font-bold tracking-wider rounded transition-colors focus-visible:ring-1 focus-visible:ring-signal",
            side === "SELL"
              ? "bg-ask text-void font-bold shadow-sm"
              : "text-fog hover:text-bone hover:bg-surface"
          )}
        >
          SELL {baseAsset}
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex-1 p-3 flex flex-col gap-3 overflow-y-auto no-scrollbar">
        {/* Order Type Toggle (Limit / Market) */}
        <div className="grid grid-cols-2 p-0.5 bg-void border border-hairline rounded">
          <button
            type="button"
            onClick={() => setType("LIMIT")}
            className={cn(
              "py-1 text-[11px] font-medium rounded transition-colors focus-visible:ring-1 focus-visible:ring-signal",
              type === "LIMIT" ? "bg-surface-raised text-bone" : "text-fog hover:text-bone"
            )}
          >
            Limit
          </button>
          <button
            type="button"
            onClick={() => setType("MARKET")}
            className={cn(
              "py-1 text-[11px] font-medium rounded transition-colors focus-visible:ring-1 focus-visible:ring-signal",
              type === "MARKET" ? "bg-surface-raised text-bone" : "text-fog hover:text-bone"
            )}
          >
            Market
          </button>
        </div>

        {/* Available Balance Inline */}
        <div className="flex items-center justify-between text-[11px] font-tabular text-fog px-0.5">
          <span>Available</span>
          <span className="text-bone">
            {available.toFixed(side === "BUY" ? 2 : 3)} {availableUnit}
          </span>
        </div>

        {/* Price Input (if Limit) */}
        {type === "LIMIT" ? (
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-medium tracking-wider text-fog">PRICE</span>
            <div className="flex items-center justify-between bg-void border border-hairline rounded px-2.5 py-1.5 focus-within:border-signal transition-colors">
              <input
                type="number"
                step="any"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="bg-transparent text-xs font-tabular text-bone w-full outline-none placeholder:text-fog/50"
                placeholder="0.00"
              />
              <span className="text-[11px] font-tabular text-fog ml-2">{quoteAsset}</span>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            <span className="text-[10px] font-medium tracking-wider text-fog">PRICE</span>
            <div className="flex items-center justify-between bg-void border border-hairline rounded px-2.5 py-1.5 opacity-80">
              <span className="text-xs font-tabular text-fog">Market execution</span>
              <span className="text-[11px] font-tabular text-fog">{quoteAsset}</span>
            </div>
          </div>
        )}

        {/* Amount Input */}
        <div className="flex flex-col gap-1">
          <span className="text-[10px] font-medium tracking-wider text-fog">AMOUNT</span>
          <div className="flex items-center justify-between bg-void border border-hairline rounded px-2.5 py-1.5 focus-within:border-signal transition-colors">
            <input
              type="number"
              step="any"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              className="bg-transparent text-xs font-tabular text-bone w-full outline-none placeholder:text-fog/50"
              placeholder="0.000"
            />
            <span className="text-[11px] font-tabular text-fog ml-2">{baseAsset}</span>
          </div>
        </div>

        {/* Percentage Preset Buttons */}
        <div className="grid grid-cols-4 gap-1">
          {[25, 50, 75, 100].map((pct) => (
            <button
              key={pct}
              type="button"
              onClick={() => handlePercentage(pct)}
              className="py-1 bg-void hover:bg-surface-raised border border-hairline text-[10px] font-tabular text-fog hover:text-bone rounded transition-colors focus-visible:ring-1 focus-visible:ring-signal"
            >
              {pct === 100 ? "MAX" : `${pct}%`}
            </button>
          ))}
        </div>

        {/* Estimated Total */}
        <div className="flex items-center justify-between py-2 border-t border-hairline text-[11px] font-tabular text-fog">
          <span>Est. Total</span>
          <span className="text-bone font-medium">
            {estTotal} {quoteAsset}
          </span>
        </div>

        {/* Error message */}
        {errorMessage && (
          <div className="text-[11px] text-ask font-tabular bg-ask/10 border border-ask/20 p-2 rounded">
            {errorMessage}
          </div>
        )}

        {/* Submit Button & Execution Pulse Latency Indicator */}
        <div className="mt-auto pt-2 flex flex-col gap-2">
          {executionMs !== null && (
            <div className="flex items-center justify-center gap-1.5 text-[11px] font-tabular text-signal bg-signal-muted border border-signal/30 py-1.5 rounded animate-fadeIn">
              <Zap size={13} className="text-signal animate-pulse" />
              <span>ROUND-TRIP: {executionMs}ms</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className={cn(
              "w-full py-2.5 rounded text-xs font-bold tracking-wider uppercase transition-all duration-150 relative overflow-hidden focus-visible:ring-1 focus-visible:ring-signal",
              side === "BUY"
                ? "bg-bid hover:brightness-110 text-void"
                : "bg-ask hover:brightness-110 text-void",
              isSubmitting && "opacity-60 cursor-not-allowed"
            )}
          >
            {isSubmitting ? "PROCESSING..." : `${side} ${baseAsset}`}
          </button>
        </div>
      </form>
    </div>
  );
}