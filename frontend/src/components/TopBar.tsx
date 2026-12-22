import { useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ChevronDown, LogOut, PanelRight, Plus, Wallet } from "lucide-react";
import { formatMoney, formatPercent, formatPrice, formatQty } from "../lib/format";
import { toneOf } from "../lib/tone";
import { useAuthLink } from "../lib/useAuthLink";
import { usePortfolio } from "../lib/usePortfolio";
import { useAccountStore } from "../store/accountStore";
import { useAuthStore } from "../store/authStore";
import { useMarketStore } from "../store/marketStore";
import { useUiStore } from "../store/uiStore";
import type { Market } from "../types";
import { CoinBadge } from "./CoinBadge";

export function TopBar({ market }: { market?: Market }) {
  const { sideOpen, set, openDialog } = useUiStore();
  const connected = useMarketStore((s) => s.connected);
  const symbol = useUiStore((s) => s.symbol);

  return (
    <header className="panel m-1.5 mb-0 flex h-15 shrink-0 items-center gap-2 px-2.5 sm:gap-4">
      {market ? (
        <>
          <button
            className="flex h-11 shrink-0 items-center gap-2.5 rounded-md px-2 text-left transition-colors hover:bg-raised"
            onClick={() => openDialog("search")}
            title="Change market (or just start typing)"
          >
            <CoinBadge asset={market.baseAsset} size={32} />
            <span>
              <h1 className="text-[15px] leading-tight font-semibold">{market.baseAsset}/{market.quoteAsset}</h1>
              <span className="block leading-tight text-dim max-sm:hidden">{market.name}</span>
            </span>
            <ChevronDown size={16} className="text-dim" />
          </button>

          <PriceSummary key={market.symbol} market={market} />
        </>
      ) : (
        <Link to={`/trade/${symbol}`} className="rounded-md px-2 py-2 text-[17px] font-semibold tracking-tight">CEX Trade</Link>
      )}

      <PortfolioSummary />

      <div className="flex-1" />
      {!connected && <span role="status" className="text-down">Reconnecting…</span>}
      <div className="flex shrink-0 items-center gap-1">
        <AccountArea />
        {market && (
          <button
            className="btn btn-ghost w-9 px-0 text-dim aria-pressed:text-ink max-lg:hidden"
            aria-pressed={sideOpen}
            aria-label="Side panel"
            title={sideOpen ? "Hide side panel" : "Show side panel"}
            onClick={() => set({ sideOpen: !sideOpen })}
          >
            <PanelRight size={18} />
          </button>
        )}
      </div>
    </header>
  );
}

function PriceSummary({ market }: { market: Market }) {
  const ticker = useMarketStore((s) => s.tickers[market.symbol]);
  // Remember the last price so a new one can flash green or red.
  const price = ticker?.lastPrice ?? null;
  const [seen, setSeen] = useState({ price, flash: "" });
  if (seen.price !== price) {
    const moved = seen.price !== null && price !== null;
    setSeen({ price, flash: !moved ? "" : price > seen.price! ? "flash-up" : "flash-down" });
  }
  if (!ticker) return null;
  if (ticker.lastPrice === null) return <p className="text-dim max-sm:hidden">No trades yet</p>;

  const { lastPrice, change24h, high24h, low24h, volume24h } = ticker;
  const tone = change24h > 0 ? "text-up" : change24h < 0 ? "text-down" : "text-dim";
  const stats = [
    ["24h high", formatPrice(high24h)],
    ["24h low", formatPrice(low24h)],
    ["24h volume", `${formatQty(volume24h, 2)} ${market.baseAsset}`],
  ];
  return (
    <div className="flex min-w-0 items-center gap-6">
      <p className="flex items-baseline gap-2.5 max-sm:flex-col max-sm:gap-0">
        <span key={lastPrice} className={`${seen.flash} text-xl leading-tight font-semibold tracking-tight max-sm:text-[16px]`}>{formatPrice(lastPrice)}</span>
        <span className={`font-medium max-sm:text-xs ${tone}`}>{formatPercent(change24h)}</span>
      </p>
      <dl className="flex gap-6 max-xl:hidden">
        {stats.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs leading-tight text-dim">{label}</dt>
            <dd className="leading-tight font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function PortfolioSummary() {
  const loaded = useAccountStore((s) => s.loaded);
  const { total, profit, percent } = usePortfolio();
  const onBalances = useLocation().pathname === "/balances";
  if (!loaded || onBalances) return null; // that page opens with the same number
  const tone = toneOf(profit ?? 0);

  return (
    <div className="flex shrink-0 items-center gap-2 max-lg:hidden">
      <span aria-hidden="true" className="h-8 w-px bg-line" />
      <Link
        to="/balances"
        title="Green or red shows your trading profit. Deposits don't count."
        className="flex h-12 flex-col justify-center rounded-md px-3 transition-colors hover:bg-raised"
      >
        <span className="text-xs leading-tight text-dim">Portfolio</span>
        <span className="flex items-baseline gap-2.5">
          <span className={`text-xl leading-tight font-semibold tracking-tight ${tone === "text-dim" ? "" : tone}`}>
            ${formatMoney(total)}
          </span>
          {percent !== null && <span className={`font-medium ${tone}`}>{formatPercent(percent)}</span>}
        </span>
      </Link>
    </div>
  );
}

function AccountArea() {
  const { user, status, logout } = useAuthStore();
  const openDialog = useUiStore((s) => s.openDialog);
  const authLink = useAuthLink();
  const menu = useRef<HTMLDivElement>(null);

  // Say nothing until the server has answered, so a signed-in user never sees "Log in".
  if (status === "checking") return <div className="h-9 w-24 rounded-md bg-raised" aria-label="Checking session" />;

  if (!user) {
    return (
      <>
        <Link className="btn btn-ghost" {...authLink("login")}>Log in</Link>
        <Link className="btn btn-solid max-sm:hidden" {...authLink("register")}>Create account</Link>
      </>
    );
  }

  const run = (action: () => void) => () => {
    menu.current?.hidePopover();
    action();
  };

  return (
    <>
      <button className="btn btn-solid max-sm:hidden" onClick={() => openDialog("deposit")}>Deposit</button>
      <button className="btn btn-ghost" popoverTarget="account-menu">
        <span className="max-w-28 truncate max-sm:max-w-16">{user.username}</span>
        <ChevronDown size={14} className="text-dim" />
      </button>
      <div
        ref={menu}
        id="account-menu"
        popover="auto"
        className="inset-auto top-[70px] right-1.5 m-0 w-64 rounded-lg border border-line bg-panel p-2 text-ink"
      >
        <p className="truncate px-3 py-2 text-dim">{user.email}</p>
        <button className="btn btn-ghost w-full justify-start" onClick={run(() => openDialog("deposit"))}>
          <Wallet size={16} /> Deposit money
        </button>
        {user.canAddTestFunds && (
          <button className="btn btn-ghost w-full justify-start" onClick={run(() => openDialog("testFunds"))}>
            <Plus size={16} /> Add test funds
          </button>
        )}
        <button className="btn btn-ghost w-full justify-start" onClick={run(logout)}>
          <LogOut size={16} /> Log out
        </button>
      </div>
    </>
  );
}
