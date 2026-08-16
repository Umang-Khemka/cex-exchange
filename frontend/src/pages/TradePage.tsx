import { useState, useEffect } from "react";
import { ChevronDown, X, RefreshCw } from "lucide-react";
import { cn } from "../lib/utils";
import { OrderBook } from "../components/OrderBook";
import { OrderForm } from "../components/OrderForm";
import { TradingChart } from "../components/TradingChart";
import { MarketTrades } from "../components/MarketTrades";
import { api } from "../lib/api";
import type {
  MarketTicker,
  OrderItem,
  FillItem,
  BalancesMap,
} from "../types";

type ActivityTab = "open" | "history" | "fills" | "balances";

const MARKETS = ["SOL/USD", "BTC/USD", "ETH/USD", "AXIS/USD"];

export function TradePage() {
  const [selectedMarket, setSelectedMarket] = useState("SOL/USD");
  const [isMarketDropdownOpen, setIsMarketDropdownOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<ActivityTab>("open");

  const [markets, setMarkets] = useState<MarketTicker[]>([]);
  const [openOrders, setOpenOrders] = useState<OrderItem[]>([]);
  const [fills, setFills] = useState<FillItem[]>([]);
  const [balances, setBalances] = useState<BalancesMap>({});

  // Input states for click-to-fill from Orderbook
  const [prefilledPrice, setPrefilledPrice] = useState<number | undefined>(undefined);
  const [prefilledQty, setPrefilledQty] = useState<number | undefined>(undefined);

  const loadData = async () => {
    const [mkts, ords, fls, bals] = await Promise.all([
      api.getMarkets(),
      api.getOrders(),
      api.getFills(),
      api.getBalances(),
    ]);
    setMarkets(mkts);
    setOpenOrders(ords);
    setFills(fls);
    setBalances(bals);
  };

  useEffect(() => {
    loadData();
  }, [selectedMarket]);

  const currentTicker =
    markets.find((m) => m.symbol === selectedMarket) || {
      symbol: selectedMarket,
      lastPrice: 148.64,
      change24h: 4.82,
      high24h: 151.23,
      low24h: 139.87,
      volume24h: 24820000,
    };

  const isPositive = currentTicker.change24h >= 0;

  const handleCancelOrder = async (orderId: number) => {
    await api.cancelOrder(orderId);
    const ords = await api.getOrders();
    setOpenOrders(ords);
  };

  const activeOpenOrders = openOrders.filter(
    (o) => o.status === "OPEN" || o.status === "PARTIALLY_FILLED"
  );

  return (
    <div className="flex flex-col h-full bg-void text-bone overflow-hidden select-none">
      {/* ── Top Market Bar ── */}
      <div className="flex items-center gap-4 px-3.5 py-2 bg-surface border-b border-hairline flex-shrink-0 overflow-x-auto no-scrollbar">
        {/* Market Selector Dropdown */}
        <div className="relative">
          <button
            onClick={() => setIsMarketDropdownOpen(!isMarketDropdownOpen)}
            className="flex items-center gap-2 px-2 py-1 bg-void border border-hairline hover:border-signal rounded transition-colors focus-visible:ring-1 focus-visible:ring-signal"
          >
            <span className="font-display font-bold text-sm tracking-wide text-bone">
              {selectedMarket}
            </span>
            <ChevronDown size={14} className="text-fog" />
          </button>

          {isMarketDropdownOpen && (
            <div className="absolute left-0 top-full mt-1 w-48 bg-surface-raised border border-hairline rounded shadow-2xl py-1 z-50">
              {MARKETS.map((m) => (
                <button
                  key={m}
                  onClick={() => {
                    setSelectedMarket(m);
                    setIsMarketDropdownOpen(false);
                  }}
                  className={cn(
                    "w-full text-left px-3 py-1.5 text-xs font-tabular transition-colors flex items-center justify-between",
                    m === selectedMarket
                      ? "bg-signal-muted text-signal font-semibold"
                      : "text-fog hover:text-bone hover:bg-surface"
                  )}
                >
                  <span>{m}</span>
                  <span className="text-[10px] text-fog">Spot</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="h-5 w-px bg-hairline flex-shrink-0" />

        {/* Live Price & 24h Change */}
        <div className="flex items-baseline gap-2 flex-shrink-0">
          <span className="font-tabular text-base font-bold text-bone">
            ${currentTicker.lastPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </span>
          <span
            className={cn(
              "font-tabular text-xs font-semibold",
              isPositive ? "text-bid" : "text-ask"
            )}
          >
            {isPositive ? "+" : ""}
            {currentTicker.change24h.toFixed(2)}%
          </span>
        </div>

        <div className="h-5 w-px bg-hairline flex-shrink-0" />

        {/* 24h Stats */}
        <div className="flex items-center gap-4 text-xs font-tabular flex-shrink-0">
          <div className="flex flex-col">
            <span className="text-[10px] text-fog tracking-wider">24H HIGH</span>
            <span className="text-bone font-medium">
              ${currentTicker.high24h?.toFixed(2) || "151.23"}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] text-fog tracking-wider">24H LOW</span>
            <span className="text-bone font-medium">
              ${currentTicker.low24h?.toFixed(2) || "139.87"}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] text-fog tracking-wider">24H VOLUME</span>
            <span className="text-bone font-medium">
              ${(currentTicker.volume24h / 1000000).toFixed(2)}M
            </span>
          </div>
        </div>
      </div>

      {/* ── Main Trading Grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-[210px_1fr_190px_240px] flex-shrink-0 border-b border-hairline h-[380px]">
        {/* Left: Live Orderbook */}
        <div className="h-full min-h-0 hidden md:block">
          <OrderBook
            market={selectedMarket}
            onSelectPrice={(p) => setPrefilledPrice(p)}
            onSelectQty={(q) => setPrefilledQty(q)}
          />
        </div>

        {/* Center-Left: Chart */}
        <div className="h-full min-h-0">
          <TradingChart market={selectedMarket} currentPrice={currentTicker.lastPrice} />
        </div>

        {/* Center-Right: Trade Tape */}
        <div className="h-full min-h-0 hidden lg:block">
          <MarketTrades market={selectedMarket} currentPrice={currentTicker.lastPrice} />
        </div>

        {/* Right: Order Form */}
        <div className="h-full min-h-0">
          <OrderForm
            market={selectedMarket}
            currentPrice={currentTicker.lastPrice}
            initialPrice={prefilledPrice}
            initialQty={prefilledQty}
            onOrderPlaced={loadData}
          />
        </div>
      </div>

      {/* ── Activity Panel (Tabs) ── */}
      <div className="flex-1 flex flex-col min-h-0 bg-surface">
        {/* Tabs Bar */}
        <div className="flex items-center justify-between border-b border-hairline px-2 bg-surface flex-shrink-0">
          <div className="flex items-center gap-0">
            {(
              [
                ["open", "Open Orders", activeOpenOrders.length],
                ["history", "Order History", null],
                ["fills", "Fills", fills.length],
                ["balances", "Balances", null],
              ] as [ActivityTab, string, number | null][]
            ).map(([key, label, count]) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 transition-colors -mb-px focus-visible:ring-1 focus-visible:ring-signal",
                  activeTab === key
                    ? "text-bone border-signal font-semibold"
                    : "text-fog border-transparent hover:text-bone"
                )}
              >
                <span>{label}</span>
                {count !== null && (
                  <span className="px-1.5 py-0.2 bg-void border border-hairline text-[10px] font-tabular text-fog rounded">
                    {count}
                  </span>
                )}
              </button>
            ))}
          </div>

          <button
            onClick={loadData}
            className="text-fog hover:text-bone p-1 rounded transition-colors focus-visible:ring-1 focus-visible:ring-signal"
            title="Refresh tables"
          >
            <RefreshCw size={13} />
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto no-scrollbar p-0">
          {activeTab === "open" && (
            <div>
              <div
                className="grid px-4 py-2 text-[10px] font-medium tracking-wider text-fog border-b border-hairline bg-void/50 sticky top-0"
                style={{ gridTemplateColumns: "110px 80px 70px 70px 100px 140px 100px 40px" }}
              >
                <span>MARKET</span>
                <span>ORDER ID</span>
                <span>TYPE</span>
                <span>SIDE</span>
                <span className="text-right">PRICE</span>
                <span className="text-right">FILLED / QTY</span>
                <span>STATUS</span>
                <span />
              </div>

              {activeOpenOrders.length === 0 ? (
                <div className="py-12 text-center text-xs font-tabular text-fog">
                  No open orders
                </div>
              ) : (
                activeOpenOrders.map((o) => (
                  <div
                    key={o.id}
                    className="grid items-center px-4 py-2 text-xs font-tabular border-b border-hairline/60 hover:bg-surface-raised transition-colors"
                    style={{ gridTemplateColumns: "110px 80px 70px 70px 100px 140px 100px 40px" }}
                  >
                    <span className="font-semibold text-bone">{o.market}</span>
                    <span className="text-fog">#{o.id}</span>
                    <span className="text-fog">{o.type}</span>
                    <span className={cn("font-semibold", o.side === "BUY" ? "text-bid" : "text-ask")}>
                      {o.side}
                    </span>
                    <span className="text-right text-bone">${o.price.toFixed(2)}</span>
                    <span className="text-right text-fog">
                      {o.filledQty.toFixed(2)} / {o.qty.toFixed(2)}
                    </span>
                    <span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-signal-muted text-bone border border-signal/20">
                        {o.status}
                      </span>
                    </span>
                    <button
                      onClick={() => handleCancelOrder(o.id)}
                      className="flex items-center justify-center w-5 h-5 rounded text-fog hover:text-ask hover:bg-ask/10 transition-colors focus-visible:ring-1 focus-visible:ring-signal"
                      title="Cancel order"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === "history" && (
            <div>
              <div
                className="grid px-4 py-2 text-[10px] font-medium tracking-wider text-fog border-b border-hairline bg-void/50 sticky top-0"
                style={{ gridTemplateColumns: "110px 80px 70px 70px 100px 100px 110px 1fr" }}
              >
                <span>MARKET</span>
                <span>ORDER ID</span>
                <span>TYPE</span>
                <span>SIDE</span>
                <span className="text-right">PRICE</span>
                <span className="text-right">QTY</span>
                <span>STATUS</span>
                <span className="text-right">TIME</span>
              </div>

              {openOrders.length === 0 ? (
                <div className="py-12 text-center text-xs font-tabular text-fog">
                  No order history
                </div>
              ) : (
                openOrders.map((o) => (
                  <div
                    key={o.id}
                    className="grid items-center px-4 py-2 text-xs font-tabular border-b border-hairline/60 hover:bg-surface-raised transition-colors"
                    style={{ gridTemplateColumns: "110px 80px 70px 70px 100px 100px 110px 1fr" }}
                  >
                    <span className="font-semibold text-bone">{o.market}</span>
                    <span className="text-fog">#{o.id}</span>
                    <span className="text-fog">{o.type}</span>
                    <span className={cn("font-semibold", o.side === "BUY" ? "text-bid" : "text-ask")}>
                      {o.side}
                    </span>
                    <span className="text-right text-bone">${o.price.toFixed(2)}</span>
                    <span className="text-right text-fog">{o.qty.toFixed(2)}</span>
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
                      {new Date(o.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === "fills" && (
            <div>
              <div
                className="grid px-4 py-2 text-[10px] font-medium tracking-wider text-fog border-b border-hairline bg-void/50 sticky top-0"
                style={{ gridTemplateColumns: "110px 80px 70px 100px 100px 80px 80px 1fr" }}
              >
                <span>MARKET</span>
                <span>FILL ID</span>
                <span>SIDE</span>
                <span className="text-right">PRICE</span>
                <span className="text-right">QTY</span>
                <span>ROLE</span>
                <span className="text-right">FEE</span>
                <span className="text-right">TIME</span>
              </div>

              {fills.length === 0 ? (
                <div className="py-12 text-center text-xs font-tabular text-fog">
                  No fills yet
                </div>
              ) : (
                fills.map((f) => (
                  <div
                    key={f.id}
                    className="grid items-center px-4 py-2 text-xs font-tabular border-b border-hairline/60 hover:bg-surface-raised transition-colors"
                    style={{ gridTemplateColumns: "110px 80px 70px 100px 100px 80px 80px 1fr" }}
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
                      {new Date(f.createdAt).toLocaleTimeString()}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === "balances" && (
            <div>
              <div
                className="grid px-4 py-2 text-[10px] font-medium tracking-wider text-fog border-b border-hairline bg-void/50 sticky top-0"
                style={{ gridTemplateColumns: "120px 1fr 1fr 1fr" }}
              >
                <span>ASSET</span>
                <span className="text-right">AVAILABLE</span>
                <span className="text-right">LOCKED</span>
                <span className="text-right">TOTAL</span>
              </div>

              {Object.entries(balances).map(([asset, bal]) => (
                <div
                  key={asset}
                  className="grid items-center px-4 py-2.5 text-xs font-tabular border-b border-hairline/60 hover:bg-surface-raised transition-colors"
                  style={{ gridTemplateColumns: "120px 1fr 1fr 1fr" }}
                >
                  <span className="font-bold text-bone">{asset}</span>
                  <span className="text-right text-bone">{bal.available.toFixed(3)}</span>
                  <span className="text-right text-fog">{bal.locked.toFixed(3)}</span>
                  <span className="text-right font-semibold text-bone">
                    {(bal.available + bal.locked).toFixed(3)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}