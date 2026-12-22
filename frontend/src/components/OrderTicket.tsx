import { useState, type CSSProperties, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { errorMessage } from "../api/client";
import { exchange } from "../api/exchange";
import { floorTo, formatMoney, formatPrice, formatQty } from "../lib/format";
import { useAuthLink } from "../lib/useAuthLink";
import { useAccountStore } from "../store/accountStore";
import { useAuthStore } from "../store/authStore";
import { useMarketStore } from "../store/marketStore";
import { useDraft, useUiStore } from "../store/uiStore";
import type { Market } from "../types";

// Shown as an estimate only. The backend charges the real fee (backend/src/lib/fee.ts).
const MAX_FEE = 0.002;

export function OrderTicket({ market }: { market: Market }) {
  const { symbol, baseAsset, quoteAsset } = market;
  const { side, type, price, qty } = useDraft(symbol);
  const { editDraft, notify, openDialog } = useUiStore();
  const navigate = useNavigate();
  const authLink = useAuthLink();
  const signedIn = useAuthStore((s) => s.status === "authenticated");
  const testFunds = useAuthStore((s) => s.user?.canAddTestFunds);
  const balances = useAccountStore((s) => s.balances);
  const book = useMarketStore((s) => s.book);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const buying = side === "BUY";
  const unit = buying ? quoteAsset : baseAsset;
  const available = balances[unit]?.available ?? 0;
  const bestPrice = (buying ? book?.asks[0] : book?.bids[0])?.price ?? book?.lastTradedPrice;
  const isMarket = type === "MARKET";
  const qtyValue = Number(qty) || 0;
  const priceValue = isMarket ? (bestPrice ?? 0) : Number(price) || 0;
  const total = priceValue * qtyValue;
  const received = (buying ? qtyValue : total) * (1 - MAX_FEE);
  const canSlide = available > 0 && (!buying || priceValue > 0);
  const portion = canSlide ? Math.min(100, Math.round(((buying ? total : qtyValue) / available) * 100)) : 0;

  const edit = (patch: Parameters<typeof editDraft>[1]) => {
    setError(null);
    editDraft(symbol, patch);
  };

  const fillPortion = (percent: number) => {
    const funds = (available * percent) / 100;
    const amount = floorTo(buying ? funds / priceValue : funds, 6);
    edit({ qty: amount > 0 ? String(amount) : "" });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!signedIn) {
      const { to, state } = authLink("login", "Log in to place your order. Your price and amount are saved.");
      return navigate(to, { state });
    }
    if (!isMarket && priceValue <= 0) return setError("Enter a price.");
    if (qtyValue <= 0) return setError("Enter an amount.");
    // For a market buy the server checks the real cost, which can span several prices.
    if (!(isMarket && buying) && (buying ? total : qtyValue) > available) return setError(`Not enough ${unit}. You have ${formatQty(available)}.`);

    setBusy(true);
    try {
      const result = await exchange.placeOrder({
        market: symbol, side, type, qty: qtyValue, ...(isMarket ? {} : { price: priceValue }),
      });
      const verb = buying ? "Bought" : "Sold";
      const size = `${formatQty(qtyValue)} ${baseAsset}`;
      if (isMarket) {
        const cut = result.remainingQty > 0 ? `. No more ${buying ? "sellers" : "buyers"}, so the rest was cancelled` : "";
        notify(`${verb} ${formatQty(result.filledQty)} ${baseAsset} at ${formatPrice(result.price)} on average${cut}`);
      } else if (result.remainingQty === 0) {
        notify(`${verb} ${size}`);
      } else {
        notify(`Order placed: ${buying ? "Buy" : "Sell"} ${size} at ${formatPrice(result.price)}`);
      }
      edit({ qty: "" });
      useAccountStore.getState().refreshSoon();
    } catch (err) {
      setError(errorMessage(err, "The order was not accepted."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate aria-label="Place an order" className="panel flex shrink-0 flex-col gap-3.5 p-3.5">
      <div role="group" aria-label="Side" className="relative grid grid-cols-2 rounded-md bg-base p-1">
        <span
          aria-hidden="true"
          className={`absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-sm transition-[translate,background-color] duration-200 ease-out ${
            buying ? "bg-up" : "translate-x-full bg-down"
          }`}
        />
        {(["BUY", "SELL"] as const).map((s) => (
          <button
            key={s} type="button" aria-pressed={side === s} onClick={() => edit({ side: s })}
            className="relative h-9 rounded-sm text-[15px] font-semibold text-dim transition-colors hover:text-ink aria-pressed:text-base-dark"
          >
            {s === "BUY" ? "Buy" : "Sell"}
          </button>
        ))}
      </div>

      <div>
        <div role="group" aria-label="Order type" className="-ml-0.5 flex gap-0.5">
          {(["LIMIT", "MARKET"] as const).map((t) => (
            <button key={t} type="button" aria-pressed={type === t} onClick={() => edit({ type: t })} className="tab">
              {t === "LIMIT" ? "Limit" : "Market"}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-dim">
          {isMarket
            ? `${buying ? "Buys" : "Sells"} now at the best price available.`
            : `Waits until it can ${buying ? "buy" : "sell"} at your price or better.`}
        </p>
      </div>

      {!isMarket && (
        <div>
          <div className="mb-1.5 flex justify-between">
            <label htmlFor="ticket-price">Price</label>
            {bestPrice != null && (
              <button type="button" className="text-accent hover:underline" onClick={() => edit({ price: String(bestPrice) })}>
                Use {formatPrice(bestPrice)}
              </button>
            )}
          </div>
          <div className="field">
            <input
              id="ticket-price" type="number" inputMode="decimal" min="0" step="any" placeholder="0.00"
              value={price} onChange={(e) => edit({ price: e.target.value })}
            />
            <span className="text-dim">{quoteAsset}</span>
          </div>
        </div>
      )}

      <div>
        <div className="mb-1.5 flex justify-between gap-2">
          <label htmlFor="ticket-qty">Amount</label>
          {signedIn && available > 0 && (
            <span className="truncate text-dim">
              {unit === quoteAsset ? formatMoney(available) : formatQty(available)} {unit} available
            </span>
          )}
          {signedIn && available <= 0 && (
            <button type="button" className="text-accent hover:underline" onClick={() => {
                if (buying) openDialog("deposit");
                else if (testFunds) openDialog("testFunds");
                else edit({ side: "BUY" });
              }}
            >
              No {unit} yet. {buying ? "Deposit" : testFunds ? "Add test funds" : "Buy some first"}
            </button>
          )}
        </div>
        <div className="field">
          <input
            id="ticket-qty" type="number" inputMode="decimal" min="0" step="any" placeholder="0"
            value={qty} onChange={(e) => edit({ qty: e.target.value })}
          />
          <span className="text-dim">{baseAsset}</span>
        </div>
        {signedIn && (
          <div className="mt-2 flex items-center gap-3">
            <input
              type="range" min={0} max={100} step={1} value={portion} disabled={!canSlide}
              aria-label={`Share of your ${unit} to use`} aria-valuetext={`${portion}%`}
              onChange={(e) => fillPortion(Number(e.target.value))}
              className="slider" style={{ "--fill": `${portion}%` } as CSSProperties}
            />
            <button
              type="button" disabled={!canSlide} onClick={() => fillPortion(100)}
              className="w-11 shrink-0 text-right text-dim hover:text-ink disabled:opacity-45"
              title={`Use all your ${unit}`}
            >
              {portion > 0 ? `${portion}%` : "Max"}
            </button>
          </div>
        )}
      </div>

      {total > 0 && (
        <dl className="grid grid-cols-[1fr_auto] gap-y-1 [&>dd]:text-right">
          <dt className="text-dim">{buying ? "You pay" : "You sell"}{isMarket && buying ? " about" : ""}</dt>
          <dd>{buying ? `${formatMoney(total)} ${quoteAsset}` : `${formatQty(qtyValue)} ${baseAsset}`}</dd>
          <dt className="text-dim">You get about</dt>
          <dd className="font-medium">
            {buying ? `${formatQty(received)} ${baseAsset}` : `${formatMoney(received)} ${quoteAsset}`}
          </dd>
          <dt className="col-span-2 text-dim">After a fee of up to 0.2%</dt>
        </dl>
      )}

      {error && <p role="alert" className="text-down">{error}</p>}
      <button
        type="submit" disabled={busy}
        className={`btn h-12 text-[15px] font-semibold text-base-dark hover:brightness-110 ${buying ? "bg-up" : "bg-down"}`}
      >
        {signedIn
          ? `${buying ? "Buy" : "Sell"} ${qtyValue > 0 ? `${formatQty(qtyValue)} ` : ""}${baseAsset}`
          : `Log in to ${buying ? "buy" : "sell"}`}
      </button>
    </form>
  );
}
