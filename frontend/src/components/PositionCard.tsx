import { formatMoney, formatPrice, formatQty } from "../lib/format";
import { usePortfolio } from "../lib/usePortfolio";
import { useAccountStore } from "../store/accountStore";
import type { Market } from "../types";
import { Profit } from "./Profit";

/** What the user holds of the coin on screen, and how the coins they bought are doing. */
export function PositionCard({ market }: { market: Market }) {
  const { loaded, balances, positions } = useAccountStore();
  const { usdValue } = usePortfolio();
  if (!loaded) return null;

  const asset = market.baseAsset;
  const { available, locked } = balances[asset] ?? { available: 0, locked: 0 };
  const owned = available + locked;
  const value = usdValue(asset, owned);
  const { bought, cost, booked } = positions[market.symbol] ?? { bought: 0, cost: 0, booked: 0 };
  const boughtValue = bought > 0 ? usdValue(asset, bought) : null;

  return (
    <section aria-label={`Your ${asset}`} className="panel shrink-0 px-4 py-3.5">
      <h2 className="font-semibold">Your {asset}</h2>
      <dl className="mt-2 grid grid-cols-[1fr_auto] gap-y-1.5 [&>dd]:text-right [&>dt]:text-dim">
        <dt>You own</dt>
        <dd>{formatQty(owned)} {asset}</dd>
        {locked > 0 && (
          <>
            <dt>In open orders</dt>
            <dd>{formatQty(locked)} {asset}</dd>
          </>
        )}
        <dt>Worth</dt>
        <dd className="font-semibold">{value === null ? "–" : `$${formatMoney(value)}`}</dd>
        <dt>Average buy price</dt>
        <dd>{bought > 0 ? `$${formatPrice(cost / bought)}` : "–"}</dd>
        <dt>Open profit</dt>
        <dd className="font-medium"><Profit value={boughtValue === null ? null : boughtValue - cost} /></dd>
        <dt>Booked profit</dt>
        <dd className="font-medium"><Profit value={booked} /></dd>
      </dl>
      {/* Starting and test funds were never bought, so they have no buy price. */}
      {bought > 0 && owned - bought > 1e-6 && (
        <p className="mt-2 text-xs text-dim">Profit covers only the {formatQty(bought)} {asset} you bought.</p>
      )}
    </section>
  );
}
