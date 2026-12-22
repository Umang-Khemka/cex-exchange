import { useEffect } from "react";
import { Navigate, useParams } from "react-router-dom";
import { AccountPanel } from "../components/AccountPanel";
import { Chart } from "../components/Chart";
import { DepositDialog } from "../components/DepositDialog";
import { OrderBook } from "../components/OrderBook";
import { OrderTicket } from "../components/OrderTicket";
import { ResizeHandle } from "../components/ResizeHandle";
import { SymbolSearch } from "../components/SymbolSearch";
import { TestFundsDialog } from "../components/TestFundsDialog";
import { TopBar } from "../components/TopBar";
import { Watchlist } from "../components/Watchlist";
import { formatPrice } from "../lib/format";
import { useAuthLink } from "../lib/useAuthLink";
import { useAuthStore } from "../store/authStore";
import { useMarketStore } from "../store/marketStore";
import { useUiStore, type MobileView } from "../store/uiStore";

const MOBILE_VIEWS: [MobileView, string][] = [
  ["chart", "Chart"],
  ["trade", "Trade"],
  ["book", "Book"],
  ["account", "Account"],
];

export function Workspace() {
  const { symbol } = useParams();
  const ui = useUiStore();
  const authLink = useAuthLink();
  const expired = useAuthStore((s) => s.expired);
  const markets = useMarketStore((s) => s.markets);
  const open = useMarketStore((s) => s.open);
  const lastPrice = useMarketStore((s) => (symbol ? s.tickers[symbol]?.lastPrice : null));
  const market = markets.find((m) => m.symbol === symbol);
  const { interval, set, openDialog, mobileView } = ui;

  useEffect(() => {
    if (!market) return;
    set({ symbol: market.symbol });
    open(market.symbol, interval);
  }, [market, interval, open, set]);

  useEffect(() => {
    if (!market) return;
    const pair = `${market.baseAsset}/${market.quoteAsset}`;
    document.title = lastPrice ? `${formatPrice(lastPrice)} ${pair}` : `${pair} · CEX Trade`;
  }, [market, lastPrice]);

  // Like TradingView: start typing anywhere to search for a market.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (useUiStore.getState().dialog || e.altKey) return;
      const shortcut = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k";
      const typing = e.target instanceof Element && e.target.closest("input, select, textarea");
      const letter = !typing && !e.ctrlKey && !e.metaKey && /^[a-z]$/i.test(e.key);
      if (!shortcut && !letter) return;
      e.preventDefault();
      openDialog("search", letter ? e.key : undefined);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openDialog]);

  if (expired) return <Navigate {...authLink("login", "Your session expired. Log in to continue.")} />;
  if (markets.length === 0) return <p className="p-6 text-dim">Loading markets…</p>;
  if (!market) return <Navigate to={`/trade/${markets[0].symbol}`} replace />;

  // Below the lg breakpoint only the chosen view is shown.
  const on = (...views: MobileView[]) => (views.includes(mobileView) ? "" : "max-lg:hidden");

  return (
    <div className="flex h-dvh flex-col">
      <TopBar market={market} />

      <main className="flex min-h-0 flex-1 p-1 max-lg:flex-col max-lg:gap-1">
        <div className={`flex min-h-0 min-w-0 flex-1 flex-col ${on("chart", "account")}`}>
          <div className={`min-h-0 flex-1 ${on("chart")}`}><Chart market={market} /></div>
          {ui.accountOpen ? (
            <ResizeHandle
              axis="y" label="Resize account panel" value={ui.accountHeight} initial={220} min={120} max={480}
              onChange={(accountHeight) => set({ accountHeight })}
            />
          ) : (
            <div className="h-1 shrink-0 max-lg:hidden" />
          )}
          <div
            className={`shrink-0 max-lg:h-auto! max-lg:min-h-0 max-lg:flex-1 ${on("account")}`}
            style={{ height: ui.accountOpen ? ui.accountHeight : 36 }}
          >
            <AccountPanel />
          </div>
        </div>

        {ui.sideOpen && (
          <ResizeHandle
            axis="x" label="Resize side panel" value={ui.sideWidth} initial={320} min={280} max={520}
            onChange={(sideWidth) => set({ sideWidth })}
          />
        )}
        <aside
          aria-label="Trading"
          className={`flex min-h-0 shrink-0 flex-col gap-1 overflow-y-auto max-lg:w-auto! max-lg:flex-1 ${on("trade", "book")} ${ui.sideOpen ? "" : "lg:hidden"}`}
          style={{ width: ui.sideWidth }}
        >
          <div className={`shrink-0 ${on("book")}`}><Watchlist current={market.symbol} /></div>
          <div className={`min-h-[180px] flex-1 ${on("book")}`}><OrderBook key={market.symbol} market={market} /></div>
          <div className={`shrink-0 ${on("trade")}`}><OrderTicket key={market.symbol} market={market} /></div>
        </aside>
      </main>

      <nav aria-label="View" className="grid shrink-0 grid-cols-4 bg-panel pb-[env(safe-area-inset-bottom)] lg:hidden">
        {MOBILE_VIEWS.map(([id, label]) => (
          <button
            key={id} aria-pressed={mobileView === id} onClick={() => set({ mobileView: id })}
            className="h-12 font-medium text-dim aria-pressed:text-ink"
          >
            {label}
          </button>
        ))}
      </nav>

      <Overlays />
    </div>
  );
}

function Overlays() {
  const dialog = useUiStore((s) => s.dialog);
  const toast = useUiStore((s) => s.toast);
  return (
    <>
      {dialog?.name === "search" && <SymbolSearch initial={dialog.note} />}
      {dialog?.name === "deposit" && <DepositDialog />}
      {dialog?.name === "testFunds" && <TestFundsDialog />}
      <div role="status" className="pointer-events-none fixed bottom-16 left-4 z-50 lg:bottom-4">
        {toast && (
          <p className={`rounded-md border border-line bg-raised px-4 py-3 ${toast.tone === "error" ? "text-down" : ""}`}>
            {toast.text}
          </p>
        )}
      </div>
    </>
  );
}
