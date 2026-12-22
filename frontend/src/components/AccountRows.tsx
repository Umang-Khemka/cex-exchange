import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowDownToLine } from "lucide-react";
import { coin } from "../lib/coins";
import { dayOf, formatDateTime, formatMoney, formatPrice, formatQty, formatTime } from "../lib/format";
import { PAYMENT_STATUS, STATUS } from "../lib/orderStatus";
import { usePortfolio } from "../lib/usePortfolio";
import { useAccountStore } from "../store/accountStore";
import { useMarketStore } from "../store/marketStore";
import type { Fill, Order, OrderSide, Payment } from "../types";
import { CancelButton, CheckPaymentButton, Status } from "./AccountTable";
import { CoinBadge } from "./CoinBadge";
import { Profit } from "./Profit";

// The lists on the full account pages. Every row starts with what happened in plain words;
// on phones the extra columns fold into the line below it.

export function OpenOrderRows({ orders }: { orders: Order[] }) {
  return (
    <List columns="minmax(0,1.5fr) minmax(0,1.3fr) minmax(0,1.3fr) minmax(0,0.8fr) 84px" head={["Order", "Price", "Filled", ">Total", ""]}>
      {orders.map((o) => {
        const base = baseOf(o.market);
        const filled = (o.filledQty / o.qty) * 100;
        return (
          <Row key={o.id}>
            <Title asset={base} side={o.side} verb={o.side === "BUY" ? "Buy" : "Sell"} detail={formatDateTime(o.createdAt)} />
            <Detail end={false}>
              {formatPrice(o.price)}
              <Small><Distance order={o} /></Small>
            </Detail>
            <Detail end={false} phone={false}>
              {formatQty(o.filledQty)} of {formatQty(o.qty)} {base}
              <span aria-hidden="true" className="mt-2 block h-1.5 max-w-44 overflow-hidden rounded-[3px] bg-raised">
                <span className="block h-full bg-accent" style={{ width: `${filled}%` }} />
              </span>
            </Detail>
            <Detail className="max-sm:order-first max-sm:col-start-2 max-sm:row-start-1">
              ${formatMoney(o.price * o.qty)}
              <Small className="sm:hidden">{formatQty(o.filledQty)} of {formatQty(o.qty)} filled</Small>
            </Detail>
            <Detail><CancelButton id={o.id} className="btn btn-soft" /></Detail>
          </Row>
        );
      })}
    </List>
  );
}

export function OrderHistoryRows({ orders }: { orders: Order[] }) {
  return byDay(orders).map(([day, rows]) => (
    <List key={day} title={day} columns="minmax(0,1.6fr) minmax(0,1fr) minmax(0,1fr) minmax(0,1fr)" head={["Order", ">Amount", ">Price", ">Status"]}>
      {rows.map((o) => {
        const base = baseOf(o.market);
        const done = o.status === "FILLED";
        return (
          <Row key={o.id}>
            <Title
              asset={base} side={o.side} verb={o.side === "BUY" ? (done ? "Bought" : "Buy") : done ? "Sold" : "Sell"}
              detail={`${o.type === "LIMIT" ? "Limit" : "Market"} · ${formatTime(o.createdAt)}`}
              phoneDetail={`${formatQty(o.qty)} at ${formatPrice(o.price)} · ${formatTime(o.createdAt)}`}
            />
            <Detail phone={false}>
              {formatQty(o.qty)} {base}
              {!done && o.filledQty > 0 && <Small>{formatQty(o.filledQty)} filled</Small>}
            </Detail>
            <Detail phone={false}>{formatPrice(o.price)}</Detail>
            <Detail><Status tone={o.status}>{STATUS[o.status]}</Status></Detail>
          </Row>
        );
      })}
    </List>
  ));
}

export function FillRows({ fills }: { fills: Fill[] }) {
  return byDay(fills).map(([day, rows]) => (
    <List key={day} title={day} columns="minmax(0,1.6fr) minmax(0,1fr) minmax(0,1fr) minmax(0,1fr) minmax(0,1fr)" head={["Trade", ">Amount", ">Price", ">Fee", ">Total"]}>
      {rows.map((f) => {
        const base = baseOf(f.market);
        const buying = f.side === "BUY";
        return (
          <Row key={f.id}>
            <Title
              asset={base} side={f.side} verb={buying ? "Bought" : "Sold"} detail={formatTime(f.createdAt)}
              phoneDetail={`${formatQty(f.qty)} at ${formatPrice(f.price)} · ${formatTime(f.createdAt)}`}
            />
            <Detail phone={false}>{formatQty(f.qty)} {base}</Detail>
            <Detail phone={false}>{formatPrice(f.price)}</Detail>
            <Detail phone={false}><span className="text-dim">{formatQty(f.fee, 8)} {f.feeAsset}</span></Detail>
            <Detail>
              <span className="font-semibold">{buying ? "−" : "+"}${formatMoney(f.price * f.qty)}</span>
              <Small className="sm:hidden">Fee {formatQty(f.fee, 8)} {f.feeAsset}</Small>
            </Detail>
          </Row>
        );
      })}
    </List>
  ));
}

export function DepositRows({ payments }: { payments: Payment[] }) {
  return (
    <List columns="minmax(0,1.6fr) minmax(0,1fr) minmax(0,1fr) 120px" head={["Deposit", ">Received", ">Status", ""]}>
      {payments.map((p) => {
        const done = p.status === "COMPLETED";
        return (
          <Row key={p.orderId}>
            <div className="flex min-w-0 items-center gap-3.5">
              <span className={`grid size-10 shrink-0 place-items-center rounded-md ${done ? "bg-up/15 text-up" : "bg-raised text-dim"}`}>
                <ArrowDownToLine size={18} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="font-semibold">₹{p.inr.toLocaleString("en-IN")}</p>
                <Small>{formatDateTime(p.createdAt)}</Small>
              </div>
            </div>
            <Detail>{done ? <span className="font-semibold text-up">+${formatMoney(p.usd)}</span> : <span className="text-dim">–</span>}</Detail>
            <Detail className="max-sm:text-left"><Status tone={p.status}>{PAYMENT_STATUS[p.status]}</Status></Detail>
            <Detail>{!done && <CheckPaymentButton orderId={p.orderId} className="btn btn-soft" />}</Detail>
          </Row>
        );
      })}
    </List>
  );
}

export function AssetRows() {
  const balances = useAccountStore((s) => s.balances);
  const { markets, tickers } = useMarketStore();
  const { usdValue, profitOf } = usePortfolio();

  return (
    <List title="Your assets" columns="minmax(0,1.5fr) minmax(0,1fr) minmax(0,1fr) minmax(0,1fr) 84px" head={["Asset", ">Price", ">Trading profit", ">Value", ""]}>
      {Object.entries(balances).map(([asset, b]) => {
        const market = markets.find((m) => m.baseAsset === asset);
        const price = market && tickers[market.symbol]?.lastPrice;
        const qty = b.available + b.locked;
        const value = usdValue(asset, qty);
        const profit = profitOf(asset);
        return (
          <Row key={asset}>
            <div className="flex min-w-0 items-center gap-3.5">
              <CoinBadge asset={asset} size={40} />
              <div className="min-w-0">
                <p className="truncate font-semibold">{market?.name ?? "US dollar"}</p>
                <Small>
                  {formatQty(qty)} {asset}{b.locked > 0 && ` · ${formatQty(b.locked)} in orders`}
                </Small>
              </div>
            </div>
            <Detail phone={false}>{price ? formatPrice(price) : <span className="text-dim">{market ? "No trades yet" : "–"}</span>}</Detail>
            <Detail phone={false}><Profit value={profit} /></Detail>
            <Detail>
              <span className="font-semibold">{value === null ? "–" : `$${formatMoney(value)}`}</span>
              {profit !== null && <Small className="sm:hidden"><Profit value={profit} /></Small>}
            </Detail>
            <Detail phone={false}>{market && <Link to={`/trade/${market.symbol}`} className="btn btn-soft">Trade</Link>}</Detail>
          </Row>
        );
      })}
    </List>
  );
}

/** What the account is worth, where it is, and what it is made of. */
export function PortfolioCard() {
  const { total, profit, percent, usdValue } = usePortfolio();
  const balances = useAccountStore((s) => s.balances);
  const inOrders = Object.entries(balances).reduce((sum, [asset, b]) => sum + (usdValue(asset, b.locked) ?? 0), 0);
  const parts = Object.entries(balances)
    .map(([asset, b]) => ({ asset, share: ((usdValue(asset, b.available + b.locked) ?? 0) / total) * 100 }))
    .filter((p) => p.share > 0)
    .sort((a, b) => b.share - a.share);

  return (
    <section aria-label="Portfolio" className="panel p-6 max-sm:p-4">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <div>
          <p className="text-dim">Total value</p>
          <p className="text-[40px] leading-tight font-semibold tracking-tight max-sm:text-[32px]">${formatMoney(total)}</p>
          <p className="mt-1 font-medium">
            {profit === null ? <span className="font-normal text-dim">No trades yet</span> : (
              <><Profit value={profit} percent={percent} /> <span className="font-normal text-dim">from trading</span></>
            )}
          </p>
        </div>
        <dl className="flex gap-10 max-sm:gap-8">
          <div>
            <dt className="text-dim">Cash to trade with</dt>
            <dd className="mt-0.5 text-lg font-semibold">${formatMoney(balances.USD?.available ?? 0)}</dd>
          </div>
          <div>
            <dt className="text-dim">Held in open orders</dt>
            <dd className="mt-0.5 text-lg font-semibold">${formatMoney(inOrders)}</dd>
          </div>
        </dl>
      </div>
      {parts.length > 0 && (
        <>
          <div aria-hidden="true" className="mt-6 flex h-3 gap-1">
            {parts.map(({ asset, share }) => (
              <span key={asset} className="min-w-1.5 rounded-[6px]" style={{ width: `${share}%`, background: coin(asset).color }} />
            ))}
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
            {parts.map(({ asset, share }) => (
              <li key={asset} className="flex items-center gap-2">
                <span aria-hidden="true" className="size-2.5 rounded-[4px]" style={{ background: coin(asset).color }} />
                {asset} <span className="text-dim">{share < 0.1 ? "<0.1" : share.toFixed(1)}%</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

// ---- shared pieces

/** `columns` is a CSS grid template; phones use two columns instead. Headings starting with > are right-aligned. */
function List({ title, head, columns, children }: { title?: string; head: string[]; columns: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5">
      {title && <h2 className="px-1 text-[15px] font-semibold">{title}</h2>}
      <div className="panel p-2" style={{ "--columns": columns } as CSSProperties}>
        <div aria-hidden="true" className="grid grid-cols-(--columns) gap-x-5 px-4 pt-2 pb-1.5 text-dim max-sm:hidden">
          {head.map((h) => <span key={h} className={h.startsWith(">") ? "text-right" : ""}>{h.replace(">", "")}</span>)}
        </div>
        <ul>{children}</ul>
      </div>
    </section>
  );
}

function Row({ children }: { children: ReactNode }) {
  return (
    <li className="grid min-h-[68px] grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-(--columns) items-center gap-x-5 gap-y-3 rounded-md px-4 py-3 transition-colors hover:bg-raised/50 max-sm:px-2">
      {children}
    </li>
  );
}

function Title({ asset, side, verb, detail, phoneDetail }: { asset: string; side: OrderSide; verb: string; detail: string; phoneDetail?: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3.5">
      <CoinBadge asset={asset} size={40} />
      <div className="min-w-0">
        <p className="font-semibold"><span className={side === "BUY" ? "text-up" : "text-down"}>{verb}</span> {asset}</p>
        <Small className={phoneDetail ? "max-sm:hidden" : ""}>{detail}</Small>
        {phoneDetail && <Small className="sm:hidden">{phoneDetail}</Small>}
      </div>
    </div>
  );
}

function Detail({ children, end = true, phone = true, className = "" }: { children: ReactNode; end?: boolean; phone?: boolean; className?: string }) {
  return <div className={`min-w-0 ${end ? "text-right" : ""} ${phone ? "empty:hidden sm:empty:block" : "max-sm:hidden"} ${className}`}>{children}</div>;
}

function Small({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={`block text-[13px] text-dim ${className}`}>{children}</span>;
}

/** How far the market is from this order's price. */
function Distance({ order }: { order: Order }) {
  const last = useMarketStore((s) => s.tickers[order.market]?.lastPrice);
  if (!last) return "No trades yet";
  const gap = ((order.price - last) / last) * 100;
  const waiting = order.side === "BUY" ? gap < 0 : gap > 0;
  if (!waiting || Math.abs(gap) < 0.005) return "At the market price";
  return `Market must ${gap < 0 ? "fall" : "rise"} ${Math.abs(gap).toFixed(2)}%`;
}

function baseOf(symbol: string) {
  return useMarketStore.getState().markets.find((m) => m.symbol === symbol)?.baseAsset ?? symbol.toUpperCase();
}

function byDay<T extends { createdAt: string }>(rows: T[]): [string, T[]][] {
  const days = new Map<string, T[]>();
  for (const row of rows) {
    const day = dayOf(row.createdAt);
    days.set(day, [...(days.get(day) ?? []), row]);
  }
  return [...days];
}
