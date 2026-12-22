import { useEffect, type CSSProperties } from "react";
import { Navigate, useParams } from "react-router-dom";
import { AccountPanel } from "../components/AccountPanel";
import { Chart } from "../components/Chart";
import { MarketList } from "../components/MarketList";
import { OrderBook } from "../components/OrderBook";
import { OrderTicket } from "../components/OrderTicket";
import { PositionCard } from "../components/PositionCard";
import { ResizeHandle } from "../components/ResizeHandle";
import { Shell } from "../components/Shell";
import { formatPrice } from "../lib/format";
import { useAuthLink } from "../lib/useAuthLink";
import { useAuthStore } from "../store/authStore";
import { useMarketStore } from "../store/marketStore";
import { useUiStore, type MobileView } from "../store/uiStore";

export function Workspace() {
  const { symbol } = useParams();
  const ui = useUiStore();
  const authLink = useAuthLink();
  const expired = useAuthStore((s) => s.expired);
  const markets = useMarketStore((s) => s.markets);
  const open = useMarketStore((s) => s.open);
  const lastPrice = useMarketStore((s) => (symbol ? s.tickers[symbol]?.lastPrice : null));
  const market = markets.find((m) => m.symbol === symbol);
  const { interval, set, openDialog, mobileView, editDraft } = ui;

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
    <Shell market={market}>
      <main className="flex min-h-0 min-w-0 flex-1 max-lg:flex-col">
        <div className={`flex min-h-0 min-w-0 flex-1 flex-col ${on("chart")}`}>
          <div className={`min-h-0 flex-1 ${on("chart")}`}><Chart market={market} /></div>
          <div className={`grid shrink-0 grid-cols-2 gap-1.5 pt-1.5 lg:hidden ${on("chart")}`}>
            {(["BUY", "SELL"] as const).map((side) => (
              <button
                key={side}
                onClick={() => {
                  editDraft(market.symbol, { side });
                  set({ mobileView: "trade" });
                }}
                className={`btn h-12 text-[15px] font-semibold text-base-dark ${side === "BUY" ? "bg-up" : "bg-down"}`}
              >
                {side === "BUY" ? "Buy" : "Sell"}
              </button>
            ))}
          </div>
          {ui.accountOpen ? (
            <ResizeHandle
              axis="y" label="Resize account panel" value={ui.accountHeight} initial={220} min={120} max={480}
              onChange={(accountHeight) => set({ accountHeight })}
            />
          ) : (
            <div className="h-1.5 shrink-0 max-lg:hidden" />
          )}
          <div
            className="shrink-0 max-lg:hidden"
            style={{ height: ui.accountOpen ? ui.accountHeight : 48 }}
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
        {/* Book above the order form. On wide screens the book gets a full-height column of its own. */}
        <aside
          aria-label="Trading"
          className={`flex min-h-0 shrink-0 flex-col gap-1.5 max-lg:flex-1 max-2xl:overflow-y-auto lg:w-(--side) 2xl:w-auto 2xl:flex-row ${on("trade", "book")} ${ui.sideOpen ? "" : "lg:hidden"}`}
          style={{ "--side": `${ui.sideWidth}px` } as CSSProperties}
        >
          <div className={`min-h-[260px] flex-1 2xl:w-[320px] 2xl:flex-none ${on("book")}`}>
            <OrderBook key={market.symbol} market={market} />
          </div>
          <div className={`flex min-h-0 shrink-0 flex-col gap-1.5 2xl:w-(--side) 2xl:overflow-y-auto ${on("trade")}`}>
            <OrderTicket key={market.symbol} market={market} />
            <div className="flex flex-1 flex-col gap-1.5 max-2xl:hidden">
              <PositionCard market={market} />
              <MarketList current={market.symbol} />
            </div>
          </div>
        </aside>
      </main>
    </Shell>
  );
}
