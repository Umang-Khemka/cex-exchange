import { useRef } from "react";
import { Link } from "react-router-dom";
import { AreaChart, CandlestickChart, ChevronDown, LineChart, LogOut, PanelRight, Plus, Search, Wallet } from "lucide-react";
import { INTERVAL_NAMES } from "../lib/intervals";
import { useAuthLink } from "../lib/useAuthLink";
import { useAuthStore } from "../store/authStore";
import { useMarketStore } from "../store/marketStore";
import { useUiStore } from "../store/uiStore";
import type { Market } from "../types";

const STYLES = [
  { id: "candles", label: "Candles", icon: CandlestickChart },
  { id: "line", label: "Line", icon: LineChart },
  { id: "area", label: "Area", icon: AreaChart },
] as const;

function AccountMenu() {
  const { user, status, logout } = useAuthStore();
  const openDialog = useUiStore((s) => s.openDialog);
  const authLink = useAuthLink();
  const menu = useRef<HTMLDivElement>(null);

  // Say nothing until the server has answered, so a signed-in user never sees "Log in".
  if (status === "checking") return <div className="h-8 w-24 rounded-md bg-raised" aria-label="Checking session" />;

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
      <button className="btn btn-ghost" popoverTarget="account-menu">
        <span className="max-w-28 truncate">{user.username}</span>
        <ChevronDown size={14} className="text-dim" />
      </button>
      <div
        ref={menu}
        id="account-menu"
        popover="auto"
        className="inset-auto top-12 right-1 m-0 w-60 rounded-lg border border-line bg-panel p-1.5 text-ink"
      >
        <p className="truncate px-3 py-2 text-dim">{user.email}</p>
        <button className="btn btn-ghost w-full justify-start" onClick={run(() => openDialog("deposit"))}>
          <Wallet size={16} /> Deposit
        </button>
        <button className="btn btn-ghost w-full justify-start" onClick={run(() => openDialog("testFunds"))}>
          <Plus size={16} /> Add test funds
        </button>
        <button className="btn btn-ghost w-full justify-start" onClick={run(logout)}>
          <LogOut size={16} /> Log out
        </button>
      </div>
    </>
  );
}

export function TopBar({ market }: { market: Market }) {
  const { interval, chartStyle, sideOpen, set, openDialog } = useUiStore();
  const connected = useMarketStore((s) => s.connected);

  return (
    <header className="panel m-1 mb-0 flex h-11 shrink-0 items-center gap-1 px-1.5">
      <button className="btn btn-ghost text-[15px] font-semibold" onClick={() => openDialog("search")} title="Find a market (or just start typing)">
        <Search size={16} className="text-dim" />
        {market.baseAsset}/{market.quoteAsset}
      </button>
      <Divider />

      <div role="group" aria-label="Interval" className="flex max-md:hidden">
        {INTERVAL_NAMES.map((name) => (
          <button
            key={name}
            aria-pressed={interval === name}
            onClick={() => set({ interval: name })}
            className="btn px-2.5 text-dim hover:bg-raised aria-pressed:text-accent"
          >
            {name}
          </button>
        ))}
      </div>
      <select
        aria-label="Interval"
        value={interval}
        onChange={(e) => set({ interval: e.target.value as typeof interval })}
        className="btn btn-ghost bg-panel md:hidden"
      >
        {INTERVAL_NAMES.map((name) => <option key={name}>{name}</option>)}
      </select>
      <Divider />

      <div role="group" aria-label="Chart style" className="flex max-sm:hidden">
        {STYLES.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            aria-pressed={chartStyle === id}
            aria-label={label}
            title={label}
            onClick={() => set({ chartStyle: id })}
            className="btn w-9 px-0 text-dim hover:bg-raised aria-pressed:text-accent"
          >
            <Icon size={18} />
          </button>
        ))}
      </div>

      <div className="flex-1" />
      {!connected && <span role="status" className="px-2 text-down">Reconnecting…</span>}
      <AccountMenu />
      <button
        className="btn w-9 px-0 text-dim hover:bg-raised aria-pressed:text-ink max-lg:hidden"
        aria-pressed={sideOpen}
        aria-label="Side panel"
        title={sideOpen ? "Hide side panel" : "Show side panel"}
        onClick={() => set({ sideOpen: !sideOpen })}
      >
        <PanelRight size={18} />
      </button>
    </header>
  );
}

function Divider() {
  return <div className="mx-1 h-5 w-px bg-line max-sm:hidden" />;
}
