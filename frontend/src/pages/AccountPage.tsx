import { useEffect, useState, type ReactNode } from "react";
import { Link, Navigate, NavLink } from "react-router-dom";
import { AssetRows, DepositRows, FillRows, OpenOrderRows, OrderHistoryRows, PortfolioCard } from "../components/AccountRows";
import { Shell } from "../components/Shell";
import { ACCOUNT_PAGES } from "../lib/accountPages";
import { formatMoney } from "../lib/format";
import { STATUS } from "../lib/orderStatus";
import { useAuthLink } from "../lib/useAuthLink";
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
  const ready = status === "authenticated" && loaded;

  useEffect(() => {
    document.title = `${page.label} · CEX Trade`;
  }, [page.label]);

  if (expired) return <Navigate {...authLink("login", "Your session expired. Log in to continue.")} />;

  return (
    <Shell>
      <main className="min-h-0 min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex min-h-full max-w-[1080px] flex-col gap-5 px-6 pt-8 pb-12 text-sm max-lg:pt-2 max-sm:gap-4 max-sm:px-1.5 max-sm:pb-6">
          <nav aria-label="Account pages" className="-mx-1 flex shrink-0 gap-0.5 overflow-x-auto [scrollbar-width:none] lg:hidden">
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

          <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-1">
            <div>
              <h1 className="text-[28px] leading-tight font-semibold tracking-tight max-sm:text-2xl">{page.label}</h1>
              <p className="mt-1 text-[15px] text-dim">{page.about}</p>
            </div>
            {ready && !empty && <PageActions tab={tab} />}
          </header>

          {status === "guest" && (
            <Message tab={tab} text="Log in to see this page.">
              <div className="flex gap-2">
                <Link className="btn btn-solid" {...authLink("login")}>Log in</Link>
                <Link className="btn btn-soft" {...authLink("register")}>Create account</Link>
              </div>
            </Message>
          )}
          {status === "authenticated" && !loaded && <p className="px-1 text-dim">Loading…</p>}
          {ready && empty && <Message tab={tab} text={page.empty}><PageActions tab={tab} always /></Message>}
          {ready && !empty && <Content tab={tab} />}
        </div>
      </main>
    </Shell>
  );
}

interface RowFilter {
  market?: string;
  side?: OrderSide;
  status?: Order["status"];
}

function Content({ tab }: { tab: AccountTab }) {
  const { openOrders, orders, fills, payments } = useAccountStore();
  const [filter, setFilter] = useState<RowFilter>({});

  if (tab === "balances") return <><PortfolioCard /><AssetRows /></>;
  if (tab === "deposits") return <><DepositRows payments={payments} /><ShowMore tab={tab} /></>;

  const shown = <T extends { market: string; side: OrderSide; status?: Order["status"] }>(rows: T[]) =>
    rows.filter((row) =>
      (!filter.market || row.market === filter.market) &&
      (!filter.side || row.side === filter.side) &&
      (!filter.status || row.status === filter.status));

  const rows = { open: shown(openOrders), history: shown(orders), fills: shown(fills) };
  const count = rows[tab].length;
  const [one, many] = tab === "fills" ? ["trade", "trades"] : ["order", "orders"];
  const traded = rows.fills.reduce((sum, f) => sum + f.price * f.qty, 0);
  const summary = `${count} ${count === 1 ? one : many}${tab === "fills" ? ` · $${formatMoney(traded)} traded` : ""}`;

  return (
    <>
      <Filters filter={filter} onChange={setFilter} withStatus={tab === "history"} summary={summary} />
      {count === 0 && <p className="panel p-6 text-center text-dim">Nothing matches these filters.</p>}
      {count > 0 && tab === "open" && <OpenOrderRows orders={rows.open} />}
      {tab === "history" && <OrderHistoryRows orders={rows.history} />}
      {tab === "fills" && <FillRows fills={rows.fills} />}
      <ShowMore tab={tab} />
    </>
  );
}

/** The header already has a Deposit button on wide screens, so pages only repeat it where it helps. */
function PageActions({ tab, always = false }: { tab: AccountTab; always?: boolean }) {
  const { openDialog, symbol, set } = useUiStore();
  const testFunds = useAuthStore((s) => s.user?.canAddTestFunds);
  if (tab === "balances" || tab === "deposits") {
    return (
      <div className="flex gap-2">
        {tab === "balances" && testFunds && <button className="btn btn-soft" onClick={() => openDialog("testFunds")}>Add test funds</button>}
        <button className={`btn btn-solid ${always ? "" : "sm:hidden"}`} onClick={() => openDialog("deposit")}>Deposit</button>
      </div>
    );
  }
  return <Link className="btn btn-solid" to={`/trade/${symbol}`} onClick={() => set({ mobileView: "trade" })}>Place an order</Link>;
}

function Message({ tab, text, children }: { tab: AccountTab; text: string; children: ReactNode }) {
  const { icon: Icon } = ACCOUNT_PAGES.find((p) => p.id === tab)!;
  return (
    <div className="panel flex flex-col items-center gap-4 px-6 py-16 text-center">
      <span className="grid size-16 place-items-center rounded-lg bg-raised text-dim"><Icon size={28} aria-hidden="true" /></span>
      <p className="max-w-[320px] text-[15px]">{text}</p>
      {children}
    </div>
  );
}

function Filters({ filter, onChange, withStatus, summary }: {
  filter: RowFilter; onChange: (filter: RowFilter) => void; withStatus: boolean; summary: string;
}) {
  const markets = useMarketStore((s) => s.markets);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div role="group" aria-label="Side" className="flex gap-0.5 rounded-md bg-panel p-[3px]">
        {([[undefined, "All"], ["BUY", "Buy"], ["SELL", "Sell"]] as [OrderSide | undefined, string][]).map(([side, label]) => (
          <button key={label} className="tab" aria-pressed={filter.side === side} onClick={() => onChange({ ...filter, side })}>
            {label}
          </button>
        ))}
      </div>
      <select
        aria-label="Market" className="select" value={filter.market ?? ""}
        onChange={(e) => onChange({ ...filter, market: e.target.value || undefined })}
      >
        <option value="">All markets</option>
        {markets.map((m) => <option key={m.id} value={m.symbol}>{m.baseAsset}/{m.quoteAsset}</option>)}
      </select>
      {withStatus && (
        <select
          aria-label="Status" className="select" value={filter.status ?? ""}
          onChange={(e) => onChange({ ...filter, status: (e.target.value || undefined) as Order["status"] | undefined })}
        >
          <option value="">Any status</option>
          {Object.entries(STATUS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      )}
      <p role="status" className="ml-auto px-1 text-dim">{summary}</p>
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
  if (count >= MAX_ROWS) return <p className="px-1 text-dim">Showing your newest {MAX_ROWS}.</p>;

  return (
    <div className="flex items-center gap-3 px-1">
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
