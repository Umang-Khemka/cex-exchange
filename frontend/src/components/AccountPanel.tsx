import { Link } from "react-router-dom";
import { ArrowUpRight, ChevronDown, ChevronUp } from "lucide-react";
import { ACCOUNT_PAGES } from "../lib/accountPages";
import { useAuthLink } from "../lib/useAuthLink";
import { useAccountStore } from "../store/accountStore";
import { useAuthStore } from "../store/authStore";
import { useUiStore } from "../store/uiStore";
import { AccountTable } from "./AccountTable";

/** A quick view of each account page, kept next to the chart. */
export function AccountPanel() {
  const { accountTab, accountOpen, set } = useUiStore();
  const authLink = useAuthLink();
  const status = useAuthStore((s) => s.status);
  const loaded = useAccountStore((s) => s.loaded);
  const openCount = useAccountStore((s) => s.openOrders.length);
  const current = ACCOUNT_PAGES.find((p) => p.id === accountTab)!;

  return (
    <section aria-label="Your account" className="panel flex h-full min-h-0 flex-col">
      <div className="flex h-12 shrink-0 items-center gap-1 pr-2">
        <div role="tablist" className="flex min-w-0 flex-1 gap-0.5 overflow-x-auto px-2.5 [scrollbar-width:none]">
          {ACCOUNT_PAGES.map(({ id, label }) => (
            <button
              key={id} role="tab" aria-selected={accountTab === id} className="tab"
              onClick={() => set({ accountTab: id, accountOpen: true })}
            >
              {label}{id === "open" && openCount > 0 && ` (${openCount})`}
            </button>
          ))}
        </div>
        <Link to={current.path} className="btn btn-soft h-8" title={`Open the ${current.label} page`}>
          Full page <ArrowUpRight size={16} className="text-dim" />
        </Link>
        <button
          className="btn btn-ghost w-8 px-0 text-dim"
          aria-label={accountOpen ? "Collapse account panel" : "Expand account panel"}
          onClick={() => set({ accountOpen: !accountOpen })}
        >
          {accountOpen ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        {status === "guest" ? (
          <div className="flex flex-wrap items-center gap-3 px-4 py-2">
            <p className="text-dim">Log in to see your orders, fills and balances.</p>
            <Link className="btn btn-soft" {...authLink("login")}>Log in</Link>
          </div>
        ) : (
          loaded && <AccountTable tab={accountTab} />
        )}
      </div>
    </section>
  );
}
