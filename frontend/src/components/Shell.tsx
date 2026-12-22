import type { ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeftRight, BookOpen, CandlestickChart, CircleAlert, CircleCheck, Wallet } from "lucide-react";
import { ACCOUNT_PAGES } from "../lib/accountPages";
import { useAccountStore } from "../store/accountStore";
import { useUiStore } from "../store/uiStore";
import type { Market } from "../types";
import { DepositDialog } from "./DepositDialog";
import { SymbolSearch } from "./SymbolSearch";
import { TestFundsDialog } from "./TestFundsDialog";
import { TopBar } from "./TopBar";

const MOBILE_VIEWS = [
  { id: "chart", label: "Chart", icon: CandlestickChart },
  { id: "trade", label: "Trade", icon: ArrowLeftRight },
  { id: "book", label: "Book", icon: BookOpen },
] as const;

/** The frame around every page except login: header, page menu, dialogs and messages. */
export function Shell({ market, children }: { market?: Market; children: ReactNode }) {
  return (
    <div className="flex h-dvh flex-col">
      <TopBar market={market} />
      <div className="flex min-h-0 flex-1 gap-1.5 p-1.5">
        <SideMenu />
        {children}
      </div>
      <BottomMenu />
      <Overlays />
    </div>
  );
}

function SideMenu() {
  const symbol = useUiStore((s) => s.symbol);
  const openCount = useAccountStore((s) => s.openOrders.length);
  const links = [{ id: "trade", path: `/trade/${symbol}`, label: "Trade", icon: CandlestickChart }, ...ACCOUNT_PAGES];

  return (
    <nav aria-label="Pages" className="panel flex w-24 shrink-0 flex-col gap-1 overflow-y-auto p-1.5 max-lg:hidden">
      {links.map(({ id, path, label, icon: Icon }) => (
        <NavLink
          key={id} to={path}
          className="relative flex h-[58px] shrink-0 flex-col items-center justify-center gap-1 rounded-md text-xs whitespace-nowrap font-medium text-dim transition-colors hover:text-ink aria-[current=page]:bg-raised aria-[current=page]:text-ink"
        >
          <Icon size={20} aria-hidden="true" />
          {label}
          {id === "open" && openCount > 0 && (
            <span
              aria-label={`${openCount} open`}
              className="absolute top-1 left-[calc(50%+6px)] min-w-[18px] rounded-sm bg-accent px-1 text-center text-[11px] leading-[18px] font-semibold text-base-dark"
            >
              {openCount}
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

function BottomMenu() {
  const { symbol, mobileView, set } = useUiStore();
  const navigate = useNavigate();
  const trading = useLocation().pathname.startsWith("/trade");
  const item = "flex h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium text-dim aria-pressed:text-ink aria-[current=page]:text-ink";

  return (
    <nav aria-label="View" className="grid shrink-0 grid-cols-4 bg-panel pb-[env(safe-area-inset-bottom)] lg:hidden">
      {MOBILE_VIEWS.map(({ id, label, icon: Icon }) => (
        <button
          key={id} aria-pressed={trading && mobileView === id} className={item}
          onClick={() => {
            set({ mobileView: id });
            if (!trading) navigate(`/trade/${symbol}`);
          }}
        >
          <Icon size={20} aria-hidden="true" />
          {label}
        </button>
      ))}
      <Link to="/balances" aria-current={trading ? undefined : "page"} className={item}>
        <Wallet size={20} aria-hidden="true" />
        Account
      </Link>
    </nav>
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
      <div role="status" className="pointer-events-none fixed inset-x-4 top-[70px] z-50 flex justify-center">
        {toast && (
          <p key={toast.id} className="toast flex items-center gap-2.5 rounded-lg border border-line bg-raised px-4 py-3 font-medium">
            {toast.tone === "error" ? <CircleAlert size={18} className="shrink-0 text-down" /> : <CircleCheck size={18} className="shrink-0 text-up" />}
            {toast.text}
          </p>
        )}
      </div>
    </>
  );
}
