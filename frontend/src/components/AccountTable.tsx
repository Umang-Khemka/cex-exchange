import { useState, type ReactNode } from "react";
import { errorMessage } from "../api/client";
import { exchange } from "../api/exchange";
import { paymentsApi } from "../api/payments";
import { ACCOUNT_PAGES } from "../lib/accountPages";
import { formatDateTime, formatMoney, formatPrice, formatQty } from "../lib/format";
import { PAYMENT_STATUS, STATUS } from "../lib/orderStatus";
import { usePortfolio } from "../lib/usePortfolio";
import { useAccountStore } from "../store/accountStore";
import { useAuthStore } from "../store/authStore";
import { useMarketStore } from "../store/marketStore";
import { useUiStore, type AccountTab } from "../store/uiStore";
import type { Order, OrderSide, Payment } from "../types";
import { CoinBadge } from "./CoinBadge";

/** The rows of one account section, for the quick view below the chart. */
export function AccountTable({ tab }: { tab: AccountTab }) {
  const { openOrders, orders, fills, balances, payments } = useAccountStore();
  const openDialog = useUiStore((s) => s.openDialog);
  const { usdValue } = usePortfolio();
  const testFunds = useAuthStore((s) => s.user?.canAddTestFunds);

  const emptyText = ACCOUNT_PAGES.find((p) => p.id === tab)!.empty;

  if (tab === "open") {
    return (
      <Table head={["Market", "Side", "#Price", "#Amount", "#Filled", "Placed", ""]} empty={emptyText}>
        {openOrders.map((o) => (
          <tr key={o.id}>
            <Pair symbol={o.market} />
            <Side side={o.side} />
            <Num>{formatPrice(o.price)}</Num>
            <Num>{formatQty(o.qty)}</Num>
            <Num>{formatQty(o.filledQty)}</Num>
            <Cell dim>{formatDateTime(o.createdAt)}</Cell>
            <Action><CancelButton id={o.id} /></Action>
          </tr>
        ))}
      </Table>
    );
  }
  if (tab === "history") {
    return (
      <Table head={["Market", "Side", "Type", "#Price", "#Amount", "#Filled", "Status", "Placed"]} empty={emptyText}>
        {orders.map((o) => (
          <tr key={o.id}>
            <Pair symbol={o.market} />
            <Side side={o.side} />
            <Cell>{o.type === "LIMIT" ? "Limit" : "Market"}</Cell>
            <Num>{formatPrice(o.price)}</Num>
            <Num>{formatQty(o.qty)}</Num>
            <Num>{formatQty(o.filledQty)}</Num>
            <Cell><Status tone={o.status}>{STATUS[o.status]}</Status></Cell>
            <Cell dim>{formatDateTime(o.createdAt)}</Cell>
          </tr>
        ))}
      </Table>
    );
  }
  if (tab === "fills") {
    return (
      <Table head={["Market", "Side", "#Price", "#Amount", "#Fee", "Role", "Time"]} empty={emptyText}>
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
        <Table head={["#Paid", "#Received", "Status", "Started", ""]} empty={emptyText}>
          {payments.map((p) => (
            <tr key={p.orderId}>
              <Num>₹{p.inr.toLocaleString("en-IN")}</Num>
              <Num>{p.status === "COMPLETED" ? `$${formatMoney(p.usd)}` : "–"}</Num>
              <Cell><Status tone={p.status}>{PAYMENT_STATUS[p.status]}</Status></Cell>
              <Cell dim>{formatDateTime(p.createdAt)}</Cell>
              <Action>{p.status !== "COMPLETED" && <CheckPaymentButton orderId={p.orderId} />}</Action>
            </tr>
          ))}
        </Table>
        <button className="btn btn-soft mx-4 my-3" onClick={() => openDialog("deposit")}>Deposit</button>
      </>
    );
  }
  return (
    <>
      <Table head={["Asset", "#Available", "#In orders", "#Total", "#Value"]} empty={emptyText}>
        {Object.entries(balances).map(([asset, b]) => {
          const value = usdValue(asset, b.available + b.locked);
          return (
            <tr key={asset}>
              <Cell><span className="flex items-center gap-2.5"><CoinBadge asset={asset} /> {asset}</span></Cell>
              <Num>{formatQty(b.available)}</Num>
              <Num>{formatQty(b.locked)}</Num>
              <Num>{formatQty(b.available + b.locked)}</Num>
              <Num>{value === null ? "–" : `$${formatMoney(value)}`}</Num>
            </tr>
          );
        })}
      </Table>
      <div className="flex gap-2 px-4 py-3">
        <button className="btn btn-soft" onClick={() => openDialog("deposit")}>Deposit</button>
        {testFunds && <button className="btn btn-soft" onClick={() => openDialog("testFunds")}>Add test funds</button>}
      </div>
    </>
  );
}

/** A leading # in a heading marks a right-aligned number column. */
function Table({ head, empty, children }: { head: string[]; empty: string; children: ReactNode[] }) {
  if (children.length === 0) return <p className="px-4 py-2 max-sm:px-2.5 text-dim">{empty}</p>;
  return (
    <table className="w-full whitespace-nowrap [&_tbody_tr:hover]:bg-raised">
      <thead className="sticky top-0 z-10 bg-panel text-left text-dim">
        <tr>
          {head.map((h) => (
            <th key={h} className={`px-4 py-2 max-sm:px-2.5 font-normal ${h.startsWith("#") ? "text-right" : ""}`}>{h.replace("#", "")}</th>
          ))}
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  );
}

function Cell({ children, dim }: { children: ReactNode; dim?: boolean }) {
  return <td className={`px-4 py-2 max-sm:px-2.5 ${dim ? "text-dim" : ""}`}>{children}</td>;
}

const STATUS_TONE: Record<Order["status"] | Payment["status"], string> = {
  OPEN: "bg-accent/15 text-accent",
  PARTIALLY_FILLED: "bg-accent/15 text-accent",
  FILLED: "bg-up/15 text-up",
  COMPLETED: "bg-up/15 text-up",
  FAILED: "bg-down/15 text-down",
  CANCELLED: "bg-raised text-dim",
  PENDING: "bg-raised text-dim",
};

export function Status({ tone, children }: { tone: keyof typeof STATUS_TONE; children: ReactNode }) {
  return <span className={`rounded-sm px-2 py-0.5 font-medium ${STATUS_TONE[tone]}`}>{children}</span>;
}

/** Stays in view when a wide table scrolls sideways. */
function Action({ children }: { children: ReactNode }) {
  return <td className="sticky right-0 bg-panel px-4 text-right max-sm:px-2.5 [tr:hover>&]:bg-raised">{children}</td>;
}

function Num({ children }: { children: ReactNode }) {
  return <td className="px-4 py-2 max-sm:px-2.5 text-right">{children}</td>;
}

function Side({ side }: { side: OrderSide }) {
  return <td className={`px-4 py-2 max-sm:px-2.5 ${side === "BUY" ? "text-up" : "text-down"}`}>{side === "BUY" ? "Buy" : "Sell"}</td>;
}

function Pair({ symbol }: { symbol: string }) {
  const market = useMarketStore((s) => s.markets.find((m) => m.symbol === symbol));
  return <Cell>{market ? `${market.baseAsset}/${market.quoteAsset}` : symbol.toUpperCase()}</Cell>;
}

const QUIET = "rounded-sm px-2 py-0.5 text-dim hover:bg-line hover:text-ink disabled:opacity-45";

export function CancelButton({ id, className = QUIET }: { id: number; className?: string }) {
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
    <button onClick={cancel} disabled={busy} className={className}>
      Cancel
    </button>
  );
}

export function CheckPaymentButton({ orderId, className = QUIET }: { orderId: string; className?: string }) {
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
    <button onClick={check} disabled={busy} className={className}>
      Check status
    </button>
  );
}
