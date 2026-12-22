import { useEffect, useState } from "react";
import { Link, Navigate, NavLink } from "react-router-dom";
import { AccountTable, type RowFilter } from "../components/AccountTable";
import { Profit } from "../components/Profit";
import { Shell } from "../components/Shell";
import { ACCOUNT_PAGES } from "../lib/accountPages";
import { coin } from "../lib/coins";
import { formatMoney } from "../lib/format";
import { STATUS } from "../lib/orderStatus";
import { useAuthLink } from "../lib/useAuthLink";
import { usePortfolio } from "../lib/usePortfolio";
import { MAX_ROWS, useAccountStore } from "../store/accountStore";
import { useAuthStore } from "../store/authStore";
import { useMarketStore } from "../store/marketStore";
import { useUiStore, type AccountTab } from "../store/uiStore";
import type { Order, OrderSide } from "../types";

export function AccountPage({ tab }: { tab: AccountTab }) {
  const page = ACCOUNT_PAGES.find((p) => p.id === tab)!;
  const { status, expired } = useAuthStore();
  const loaded = useAccountStore((s) => s.loaded);
  const authLink = useAuthLink();
  const empty = useAccountStore((s) =>
    ({ open: s.openOrders, history: s.orders, fills: s.fills, deposits: s.payments, balances: null })[tab]?.length === 0);
  const [filter, setFilter] = useState<RowFilter>({});

  useEffect(() => {
    document.title = `${page.label} · CEX Trade`;
  }, [page.label]);

  if (expired) return <Navigate {...authLink("login", "Your session expired. Log in to continue.")} />;

  return (
    <Shell>
      <main className="panel flex min-h-0 min-w-0 flex-1 flex-col">
        <nav aria-label="Account pages" className="flex shrink-0 gap-0.5 overflow-x-auto px-2.5 pt-2.5 [scrollbar-width:none] lg:hidden">
          {ACCOUNT_PAGES.map(({ id, path, label }) => (
            <NavLink
              key={id} to={path}
              ref={(el) => { if (id === tab) el?.scrollIntoView({ block: "nearest", inline: "center" }); }}
              className="tab flex shrink-0 items-center aria-[current=page]:bg-raised aria-[current=page]:text-ink"
            >
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 pt-5 pb-4 max-sm:px-2.5 max-sm:pt-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{page.label}</h1>
            <p className="mt-0.5 text-dim">{page.about}</p>
          </div>
          {status === "authenticated" && loaded && !empty && <PageActions tab={tab} />}
        </div>

        {status === "guest" && (
          <div className="flex flex-col items-start gap-3 px-4 max-sm:px-2.5">
            <p>Log in to see this page.</p>
            <div className="flex gap-2">
              <Link className="btn btn-solid" {...authLink("login")}>Log in</Link>
              <Link className="btn btn-soft" {...authLink("register")}>Create account</Link>
            </div>
          </div>
        )}
        {status === "authenticated" && !loaded && <p className="px-4 text-dim max-sm:px-2.5">Loading…</p>}
        {status === "authenticated" && loaded && empty && <EmptyState tab={tab} />}
        {status === "authenticated" && loaded && !empty && (
          <>
            {tab === "balances" && <PortfolioTotal />}
            {(tab === "open" || tab === "history" || tab === "fills") && (
              <Filters filter={filter} onChange={setFilter} withStatus={tab === "history"} />
            )}
            <div className="min-h-0 flex-1 overflow-auto pb-3">
              <AccountTable tab={tab} page filter={filter} />
              <ShowMore tab={tab} />
            </div>
          </>
        )}
      </main>
    </Shell>
  );
}

function PageActions({ tab }: { tab: AccountTab }) {
  const { openDialog, symbol, set } = useUiStore();
  const testFunds = useAuthStore((s) => s.user?.canAddTestFunds);
  if (tab === "balances" || tab === "deposits") {
    return (
      <div className="flex gap-2">
        {tab === "balances" && testFunds && <button className="btn btn-soft" onClick={() => openDialog("testFunds")}>Add test funds</button>}
        <button className="btn btn-solid" onClick={() => openDialog("deposit")}>Deposit</button>
      </div>
    );
  }
  return <Link className="btn btn-solid" to={`/trade/${symbol}`} onClick={() => set({ mobileView: "trade" })}>Place an order</Link>;
}

function EmptyState({ tab }: { tab: AccountTab }) {
  const { icon: Icon, empty } = ACCOUNT_PAGES.find((p) => p.id === tab)!;
  return (
    <div className="m-auto flex max-w-[320px] flex-col items-center gap-4 px-4 pb-[10vh] text-center">
      <span className="grid size-16 place-items-center rounded-lg bg-raised text-dim"><Icon size={28} aria-hidden="true" /></span>
      <p className="text-[15px]">{empty}</p>
      <PageActions tab={tab} />
    </div>
  );
}

function PortfolioTotal() {
  const { total, profit, percent, usdValue } = usePortfolio();
  const balances = useAccountStore((s) => s.balances);
  const parts = Object.entries(balances)
    .map(([asset, b]) => ({ asset, share: ((usdValue(asset, b.available + b.locked) ?? 0) / total) * 100 }))
    .filter((p) => p.share > 0)
    .sort((a, b) => b.share - a.share);

  return (
    <div className="shrink-0 px-4 pb-4 max-sm:px-2.5">
      <p>
        <span className="block text-dim">Total value</span>
        <span className="text-[32px] leading-tight font-semibold tracking-tight">${formatMoney(total)}</span>
      </p>
      {profit !== null && (
        <p className="mt-0.5 text-[15px] font-medium">
          <Profit value={profit} percent={percent} /> <span className="font-normal text-dim">from trading</span>
        </p>
      )}
      {parts.length > 0 && (
        <>
          <div aria-hidden="true" className="mt-4 flex h-2.5 max-w-[640px] gap-0.5 overflow-hidden rounded-sm">
            {parts.map(({ asset, share }) => <span key={asset} style={{ width: `${share}%`, background: coin(asset).color }} />)}
          </div>
          <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
            {parts.map(({ asset, share }) => (
              <li key={asset} className="flex items-center gap-2">
                <span aria-hidden="true" className="size-2.5 rounded-[4px]" style={{ background: coin(asset).color }} />
                {asset} <span className="text-dim">{share < 0.1 ? "<0.1" : share.toFixed(1)}%</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function Filters({ filter, onChange, withStatus }: { filter: RowFilter; onChange: (filter: RowFilter) => void; withStatus: boolean }) {
  const markets = useMarketStore((s) => s.markets);
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2 px-4 pb-2 max-sm:px-2.5">
      <label className="field h-9">
        <select
          aria-label="Market" value={filter.market ?? ""}
          onChange={(e) => onChange({ ...filter, market: e.target.value || undefined })}
        >
          <option value="">All markets</option>
          {markets.map((m) => <option key={m.id} value={m.symbol}>{m.baseAsset}/{m.quoteAsset}</option>)}
        </select>
      </label>
      {withStatus && (
        <label className="field h-9">
          <select
            aria-label="Status" value={filter.status ?? ""}
            onChange={(e) => onChange({ ...filter, status: (e.target.value || undefined) as Order["status"] | undefined })}
          >
            <option value="">Any status</option>
            {Object.entries(STATUS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      )}
      <div role="group" aria-label="Side" className="flex gap-0.5">
        {([[undefined, "All"], ["BUY", "Buy"], ["SELL", "Sell"]] as [OrderSide | undefined, string][]).map(([side, label]) => (
          <button key={label} className="tab" aria-pressed={filter.side === side} onClick={() => onChange({ ...filter, side })}>
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Lists load the newest rows first. Filters only look through the rows loaded so far. */
function ShowMore({ tab }: { tab: AccountTab }) {
  const { orders, fills, payments, limit, showMore } = useAccountStore();
  const [busy, setBusy] = useState(false);
  const count = { open: 0, balances: 0, history: orders.length, fills: fills.length, deposits: payments.length }[tab];
  // A full list means there may be older rows.
  if (count === 0 || (count < limit && !busy)) return null;
  if (count >= MAX_ROWS) return <p className="px-4 py-3 text-dim max-sm:px-2.5">Showing your newest {MAX_ROWS}.</p>;

  return (
    <div className="flex items-center gap-3 px-4 py-3 max-sm:px-2.5">
      <button
        className="btn btn-soft" disabled={busy}
        onClick={async () => {
          setBusy(true);
          await showMore();
          setBusy(false);
        }}
      >
        Show older
      </button>
      <span className="text-dim">Showing your newest {count}</span>
    </div>
  );
}
