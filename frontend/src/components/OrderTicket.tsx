import { useState, type FormEvent } from "react";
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

export function OrderTicket({ market }: { market: Market }) {
  const { symbol, baseAsset, quoteAsset } = market;
  const { side, type, price, qty } = useDraft(symbol);
  const { editDraft, notify } = useUiStore();
  const navigate = useNavigate();
  const authLink = useAuthLink();
  const signedIn = useAuthStore((s) => s.status === "authenticated");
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

  const edit = (patch: Parameters<typeof editDraft>[1]) => {
    setError(null);
    editDraft(symbol, patch);
  };

  const fillPortion = (portion: number) => {
    const amount = buying ? (available * portion) / priceValue : available * portion;
    edit({ qty: String(floorTo(amount, 6)) });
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
    <form onSubmit={submit} noValidate aria-label="Place an order" className="panel flex shrink-0 flex-col gap-3 p-3">
      <div role="group" aria-label="Side" className="grid grid-cols-2 gap-1 rounded-md bg-base p-1">
        <button
          type="button" aria-pressed={buying} onClick={() => edit({ side: "BUY" })}
          className="h-8 rounded font-semibold text-dim hover:text-ink aria-pressed:bg-up aria-pressed:text-base-dark"
        >
          Buy
        </button>
        <button
          type="button" aria-pressed={!buying} onClick={() => edit({ side: "SELL" })}
          className="h-8 rounded font-semibold text-dim hover:text-ink aria-pressed:bg-down aria-pressed:text-base-dark"
        >
          Sell
        </button>
      </div>

      <div role="group" aria-label="Order type" className="-my-1 flex gap-4">
        {(["LIMIT", "MARKET"] as const).map((t) => (
          <button
            key={t} type="button" aria-pressed={type === t} onClick={() => edit({ type: t })}
            className="py-1 font-medium text-dim hover:text-ink aria-pressed:text-ink aria-pressed:underline aria-pressed:decoration-2 aria-pressed:underline-offset-6"
          >
            {t === "LIMIT" ? "Limit" : "Market"}
          </button>
        ))}
      </div>

      {!isMarket && <div>
        <div className="mb-1.5 flex justify-between">
          <label htmlFor="ticket-price">Limit price</label>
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
      </div>}

      <div>
        <label htmlFor="ticket-qty" className="mb-1.5 block">Amount</label>
        <div className="field">
          <input
            id="ticket-qty" type="number" inputMode="decimal" min="0" step="any" placeholder="0"
            value={qty} onChange={(e) => edit({ qty: e.target.value })}
          />
          <span className="text-dim">{baseAsset}</span>
        </div>
        {signedIn && (
          <div className="mt-1.5 grid grid-cols-4 gap-1">
            {[25, 50, 75, 100].map((pct) => (
              <button
                key={pct} type="button" onClick={() => fillPortion(pct / 100)}
                disabled={available <= 0 || (buying && priceValue <= 0)}
                className="h-7 rounded bg-raised text-dim hover:text-ink disabled:opacity-45"
              >
                {pct}%
              </button>
            ))}
          </div>
        )}
      </div>

      <dl className="grid grid-cols-[1fr_auto] gap-y-1 [&>dd]:text-right">
        <dt className="text-dim">{isMarket ? "Estimated total" : "Total"}</dt>
        <dd>{formatMoney(total)} {quoteAsset}</dd>
        {signedIn && (
          <>
            <dt className="text-dim">Available</dt>
            <dd>{unit === quoteAsset ? formatMoney(available) : formatQty(available)} {unit}</dd>
          </>
        )}
      </dl>

      {error && <p role="alert" className="text-down">{error}</p>}
      <button
        type="submit" disabled={busy}
        className={`btn h-10 font-semibold text-base-dark hover:brightness-110 ${buying ? "bg-up" : "bg-down"}`}
      >
        {signedIn ? `${buying ? "Buy" : "Sell"} ${baseAsset}` : `Log in to ${buying ? "buy" : "sell"}`}
      </button>
    </form>
  );
}
