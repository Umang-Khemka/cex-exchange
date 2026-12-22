import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, ChevronUp } from "lucide-react";
import { errorMessage } from "../api/client";
import { exchange } from "../api/exchange";
import { paymentsApi } from "../api/payments";
import { formatDateTime, formatMoney, formatPrice, formatQty } from "../lib/format";
import { useAuthLink } from "../lib/useAuthLink";
import { isOpen, useAccountStore } from "../store/accountStore";
import { useAuthStore } from "../store/authStore";
import { useMarketStore } from "../store/marketStore";
import { useUiStore, type AccountTab } from "../store/uiStore";
import type { Order, OrderSide, Payment } from "../types";

const TABS: [AccountTab, string][] = [
  ["open", "Open orders"],
  ["history", "Order history"],
  ["fills", "Fills"],
  ["balances", "Balances"],
  ["deposits", "Deposits"],
];

const STATUS: Record<Order["status"], string> = {
  OPEN: "Open",
  PARTIALLY_FILLED: "Partly filled",
  FILLED: "Filled",
  CANCELLED: "Cancelled",
};

const PAYMENT_STATUS: Record<Payment["status"], string> = {
  PENDING: "Not completed",
  COMPLETED: "Completed",
  FAILED: "Failed",
};

export function AccountPanel() {
  const { accountTab, accountOpen, set } = useUiStore();
  const authLink = useAuthLink();
  const status = useAuthStore((s) => s.status);
  const loaded = useAccountStore((s) => s.loaded);
  const openCount = useAccountStore((s) => s.orders.filter(isOpen).length);

  return (
    <section aria-label="Your account" className="panel flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-center border-b border-line pr-1">
        <div role="tablist" className="flex min-w-0 flex-1 overflow-x-auto px-1">
          {TABS.map(([id, label]) => (
            <button
              key={id} role="tab" aria-selected={accountTab === id} className="tab"
              onClick={() => set({ accountTab: id, accountOpen: true })}
            >
              {label}{id === "open" && openCount > 0 && ` (${openCount})`}
            </button>
          ))}
        </div>
        <button
          className="btn btn-ghost w-8 px-0 text-dim max-lg:hidden"
          aria-label={accountOpen ? "Collapse account panel" : "Expand account panel"}
          onClick={() => set({ accountOpen: !accountOpen })}
        >
          {accountOpen ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        {status === "guest" ? (
          <div className="flex flex-wrap items-center gap-3 p-4">
            <p className="text-dim">Log in to see your orders, fills and balances.</p>
            <Link className="btn bg-raised hover:bg-line" {...authLink("login")}>Log in</Link>
          </div>
        ) : (
          loaded && <TabContent tab={accountTab} />
        )}
      </div>
    </section>
  );
}

function TabContent({ tab }: { tab: AccountTab }) {
  const { orders, fills, balances, payments } = useAccountStore();
  const openDialog = useUiStore((s) => s.openDialog);

  if (tab === "open") {
    return (
      <Table head={["Market", "Side", "#Price", "#Amount", "#Filled", "Placed", ""]} empty="No open orders.">
        {orders.filter(isOpen).map((o) => (
          <tr key={o.id}>
            <Pair symbol={o.market} />
            <Side side={o.side} />
            <Num>{formatPrice(o.price)}</Num>
            <Num>{formatQty(o.qty)}</Num>
            <Num>{formatQty(o.filledQty)}</Num>
            <Cell dim>{formatDateTime(o.createdAt)}</Cell>
            <td className="px-3 text-right"><CancelButton id={o.id} /></td>
          </tr>
        ))}
      </Table>
    );
  }
  if (tab === "history") {
    return (
      <Table head={["Market", "Side", "#Price", "#Amount", "#Filled", "Status", "Placed"]} empty="You haven't placed an order yet.">
        {orders.map((o) => (
          <tr key={o.id}>
            <Pair symbol={o.market} />
            <Side side={o.side} />
            <Num>{formatPrice(o.price)}</Num>
            <Num>{formatQty(o.qty)}</Num>
            <Num>{formatQty(o.filledQty)}</Num>
            <Cell>{STATUS[o.status]}</Cell>
            <Cell dim>{formatDateTime(o.createdAt)}</Cell>
          </tr>
        ))}
      </Table>
    );
  }
  if (tab === "fills") {
    return (
      <Table head={["Market", "Side", "#Price", "#Amount", "#Fee", "Role", "Time"]} empty="No fills yet. Matched orders are listed here.">
        {fills.map((f) => (
          <tr key={f.id}>
            <Pair symbol={f.market} />
            <Side side={f.side} />
            <Num>{formatPrice(f.price)}</Num>
            <Num>{formatQty(f.qty)}</Num>
            <Num>{formatQty(f.fee, 8)} {f.feeAsset}</Num>
            <Cell>{f.role === "MAKER" ? "Maker" : "Taker"}</Cell>
            <Cell dim>{formatDateTime(f.createdAt)}</Cell>
          </tr>
        ))}
      </Table>
    );
  }
  if (tab === "deposits") {
    return (
      <>
        <Table head={["#Paid", "#Received", "Status", "Started", ""]} empty="No deposits yet.">
          {payments.map((p) => (
            <tr key={p.orderId}>
              <Num>₹{p.inr.toLocaleString("en-IN")}</Num>
              <Num>{p.status === "COMPLETED" ? `$${formatMoney(p.usd)}` : "–"}</Num>
              <Cell>{PAYMENT_STATUS[p.status]}</Cell>
              <Cell dim>{formatDateTime(p.createdAt)}</Cell>
              <td className="px-3 text-right">{p.status !== "COMPLETED" && <CheckPaymentButton orderId={p.orderId} />}</td>
            </tr>
          ))}
        </Table>
        <button className="btn m-3 bg-raised hover:bg-line" onClick={() => openDialog("deposit")}>Deposit</button>
      </>
    );
  }
  return (
    <>
      <Table head={["Asset", "#Available", "#In orders", "#Total"]} empty="No balances.">
        {Object.entries(balances).map(([asset, b]) => (
          <tr key={asset}>
            <Cell>{asset}</Cell>
            <Num>{formatQty(b.available)}</Num>
            <Num>{formatQty(b.locked)}</Num>
            <Num>{formatQty(b.available + b.locked)}</Num>
          </tr>
        ))}
      </Table>
      <div className="flex gap-2 p-3">
        <button className="btn bg-raised hover:bg-line" onClick={() => openDialog("deposit")}>Deposit</button>
        <button className="btn bg-raised hover:bg-line" onClick={() => openDialog("testFunds")}>Add test funds</button>
      </div>
    </>
  );
}

/** A leading # in a heading marks a right-aligned number column. */
function Table({ head, empty, children }: { head: string[]; empty: string; children: ReactNode[] }) {
  if (children.length === 0) return <p className="p-4 text-dim">{empty}</p>;
  return (
    <table className="w-full whitespace-nowrap [&_tbody_tr:hover]:bg-raised">
      <thead className="sticky top-0 bg-panel text-left text-dim">
        <tr>
          {head.map((h) => (
            <th key={h} className={`px-3 py-2 font-normal ${h.startsWith("#") ? "text-right" : ""}`}>{h.replace("#", "")}</th>
          ))}
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  );
}

function Cell({ children, dim }: { children: ReactNode; dim?: boolean }) {
  return <td className={`px-3 py-1.5 ${dim ? "text-dim" : ""}`}>{children}</td>;
}

function Num({ children }: { children: ReactNode }) {
  return <td className="px-3 py-1.5 text-right">{children}</td>;
}

function Side({ side }: { side: OrderSide }) {
  return <td className={`px-3 py-1.5 ${side === "BUY" ? "text-up" : "text-down"}`}>{side === "BUY" ? "Buy" : "Sell"}</td>;
}

function Pair({ symbol }: { symbol: string }) {
  const market = useMarketStore((s) => s.markets.find((m) => m.symbol === symbol));
  return <Cell>{market ? `${market.baseAsset}/${market.quoteAsset}` : symbol.toUpperCase()}</Cell>;
}

function CancelButton({ id }: { id: number }) {
  const notify = useUiStore((s) => s.notify);
  const [busy, setBusy] = useState(false);

  const cancel = async () => {
    setBusy(true);
    try {
      await exchange.cancelOrder(id);
      notify("Order cancelled");
      useAccountStore.getState().refreshSoon();
    } catch (error) {
      notify(errorMessage(error, "Could not cancel the order."), "error");
      setBusy(false);
    }
  };

  return (
    <button onClick={cancel} disabled={busy} className="rounded px-2 py-0.5 text-dim hover:bg-line hover:text-ink disabled:opacity-45">
      Cancel
    </button>
  );
}

function CheckPaymentButton({ orderId }: { orderId: string }) {
  const notify = useUiStore((s) => s.notify);
  const [busy, setBusy] = useState(false);

  const check = async () => {
    setBusy(true);
    try {
      const { status, usd } = await paymentsApi.check(orderId);
      notify(status === "COMPLETED" ? `Deposit complete. $${formatMoney(usd!)} added` : "Razorpay has no payment for this deposit.");
      if (status === "COMPLETED") useAccountStore.getState().refresh();
    } catch (error) {
      notify(errorMessage(error, "Could not check the payment."), "error");
    }
    setBusy(false);
  };

  return (
    <button onClick={check} disabled={busy} className="rounded px-2 py-0.5 text-dim hover:bg-line hover:text-ink disabled:opacity-45">
      Check status
    </button>
  );
}
