import { useState, useEffect } from "react";
import { Download } from "lucide-react";
import { cn } from "../lib/utils";
import { api } from "../lib/api";
import type { OrderItem, FillItem } from "../types";

type FilterTab = "all" | "orders" | "fills";

export function HistoryPage() {
  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [fills, setFills] = useState<FillItem[]>([]);

  useEffect(() => {
    Promise.all([api.getOrders(), api.getFills()]).then(([ords, fls]) => {
      setOrders(ords);
      setFills(fls);
    });
  }, []);

  return (
    <div className="p-6 max-w-5xl mx-auto flex flex-col gap-6 select-none">
      {/* ── Page Header ── */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-bone">
            ACTIVITY & EXECUTION LOG
          </h1>
          <p className="text-xs text-fog mt-1 font-tabular">
            Full audit log of matching engine events, orders, and fills
          </p>
        </div>

        <button className="flex items-center gap-1.5 px-3 py-1.5 bg-surface border border-hairline hover:border-signal text-fog hover:text-bone text-xs font-tabular rounded transition-colors focus-visible:ring-1 focus-visible:ring-signal">
          <Download size={13} />
          <span>Export CSV</span>
        </button>
      </div>

      {/* ── Filter Tabs ── */}
      <div className="flex items-center gap-1 bg-surface border border-hairline p-1 rounded w-fit">
        {(
          [
            ["all", "All Activity"],
            ["orders", `Orders (${orders.length})`],
            ["fills", `Fills (${fills.length})`],
          ] as [FilterTab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={cn(
              "px-3 py-1.5 text-xs font-medium rounded transition-colors focus-visible:ring-1 focus-visible:ring-signal",
              activeTab === key
                ? "bg-signal text-bone font-semibold"
                : "text-fog hover:text-bone"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ── Activity Table ── */}
      <div className="bg-surface border border-hairline overflow-hidden">
        {(activeTab === "all" || activeTab === "orders") && (
          <div>
            <div className="px-4 py-2 bg-void border-b border-hairline text-[10px] font-bold tracking-wider text-fog">
              ORDERS LOG
            </div>
            <div
              className="grid px-4 py-2 text-[10px] font-medium tracking-wider text-fog border-b border-hairline bg-void/50"
              style={{ gridTemplateColumns: "110px 90px 80px 80px 110px 110px 120px 1fr" }}
            >
              <span>MARKET</span>
              <span>ORDER ID</span>
              <span>TYPE</span>
              <span>SIDE</span>
              <span className="text-right">PRICE</span>
              <span className="text-right">AMOUNT</span>
              <span>STATUS</span>
              <span className="text-right">TIMESTAMP</span>
            </div>

            {orders.length === 0 ? (
              <div className="py-8 text-center text-xs font-tabular text-fog">
                No orders recorded
              </div>
            ) : (
              orders.map((o) => (
                <div
                  key={o.id}
                  className="grid items-center px-4 py-3 text-xs font-tabular border-b border-hairline/60 hover:bg-surface-raised transition-colors"
                  style={{ gridTemplateColumns: "110px 90px 80px 80px 110px 110px 120px 1fr" }}
                >
                  <span className="font-semibold text-bone">{o.market}</span>
                  <span className="text-fog">#{o.id}</span>
                  <span className="text-fog">{o.type}</span>
                  <span className={cn("font-semibold", o.side === "BUY" ? "text-bid" : "text-ask")}>
                    {o.side}
                  </span>
                  <span className="text-right text-bone">${o.price.toFixed(2)}</span>
                  <span className="text-right text-fog">{o.qty.toFixed(3)}</span>
                  <span>
                    <span
                      className={cn(
                        "px-1.5 py-0.5 rounded text-[10px] font-medium border",
                        o.status === "FILLED"
                          ? "bg-bid/10 text-bid border-bid/20"
                          : o.status === "CANCELLED"
                          ? "bg-fog/10 text-fog border-hairline"
                          : "bg-signal-muted text-bone border-signal/20"
                      )}
                    >
                      {o.status}
                    </span>
                  </span>
                  <span className="text-right text-fog text-[11px]">
                    {new Date(o.createdAt).toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
        )}

        {(activeTab === "all" || activeTab === "fills") && (
          <div className={activeTab === "all" ? "mt-4 border-t border-hairline" : ""}>
            <div className="px-4 py-2 bg-void border-b border-hairline text-[10px] font-bold tracking-wider text-fog">
              MATCHED FILLS
            </div>
            <div
              className="grid px-4 py-2 text-[10px] font-medium tracking-wider text-fog border-b border-hairline bg-void/50"
              style={{ gridTemplateColumns: "110px 90px 80px 110px 110px 90px 90px 1fr" }}
            >
              <span>MARKET</span>
              <span>FILL ID</span>
              <span>SIDE</span>
              <span className="text-right">FILL PRICE</span>
              <span className="text-right">QTY</span>
              <span>ROLE</span>
              <span className="text-right">FEE</span>
              <span className="text-right">TIMESTAMP</span>
            </div>

            {fills.length === 0 ? (
              <div className="py-8 text-center text-xs font-tabular text-fog">
                No fills recorded
              </div>
            ) : (
              fills.map((f) => (
                <div
                  key={f.id}
                  className="grid items-center px-4 py-3 text-xs font-tabular border-b border-hairline/60 hover:bg-surface-raised transition-colors"
                  style={{ gridTemplateColumns: "110px 90px 80px 110px 110px 90px 90px 1fr" }}
                >
                  <span className="font-semibold text-bone">{f.market}</span>
                  <span className="text-fog">#{f.id}</span>
                  <span className={cn("font-semibold", f.side === "BUY" ? "text-bid" : "text-ask")}>
                    {f.side}
                  </span>
                  <span className="text-right text-bone">${f.price.toFixed(2)}</span>
                  <span className="text-right text-fog">{f.qty.toFixed(3)}</span>
                  <span>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-void border border-hairline text-fog">
                      {f.type}
                    </span>
                  </span>
                  <span className="text-right text-fog">${f.fee.toFixed(2)}</span>
                  <span className="text-right text-fog text-[11px]">
                    {new Date(f.createdAt).toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}