import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Search, TrendingUp, TrendingDown } from "lucide-react";
import { cn } from "../lib/utils";
import { api } from "../lib/api";
import type { MarketTicker } from "../types";

export function MarketsPage() {
  const navigate = useNavigate();
  const [markets, setMarkets] = useState<MarketTicker[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    api.getMarkets().then(setMarkets);
  }, []);

  const filteredMarkets = markets.filter(
    (m) =>
      m.symbol.toLowerCase().includes(search.toLowerCase()) ||
      (m.name && m.name.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="p-6 max-w-5xl mx-auto flex flex-col gap-6 select-none">
      {/* ── Header & Search ── */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-bone">
            SPOT MARKETS
          </h1>
          <p className="text-xs text-fog mt-1 font-tabular">
            Sub-10ms matching across live cryptocurrency pairs
          </p>
        </div>

        <div className="flex items-center gap-2 bg-surface border border-hairline rounded px-3 py-1.5 w-64 focus-within:border-signal transition-colors">
          <Search size={14} className="text-fog flex-shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search symbol or name..."
            className="bg-transparent text-xs font-tabular text-bone placeholder:text-fog/50 outline-none w-full"
          />
        </div>
      </div>

      {/* ── Markets Table ── */}
      <div className="bg-surface border border-hairline overflow-hidden">
        {/* Table Header */}
        <div
          className="grid items-center px-4 py-2.5 text-[10px] font-medium tracking-wider text-fog border-b border-hairline bg-void gap-x-6"
          style={{ gridTemplateColumns: "180px 130px 130px 1fr 1fr 110px 80px" }}
        >
          <span>MARKET</span>
          <span className="text-right">LAST PRICE</span>
          <span className="text-right">24H CHANGE</span>
          <span className="text-right">24H HIGH</span>
          <span className="text-right">24H LOW</span>
          <span className="text-right">24H VOLUME</span>
          <span />
        </div>

        {/* Rows */}
        {filteredMarkets.map((m) => {
          const isPositive = m.change24h >= 0;
          return (
            <div
              key={m.symbol}
              onClick={() => navigate("/trade")}
              className="grid items-center px-4 py-3.5 text-xs font-tabular border-b border-hairline/60 hover:bg-surface-raised transition-colors cursor-pointer group gap-x-6"
              style={{ gridTemplateColumns: "180px 130px 130px 1fr 1fr 110px 80px" }}
            >
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded bg-void border border-hairline flex items-center justify-center font-bold text-bone text-xs group-hover:border-signal transition-colors">
                  {m.symbol.slice(0, 3)}
                </div>
                <div>
                  <div className="font-bold text-bone flex items-center gap-1.5">
                    <span>{m.symbol}</span>
                    <span className="text-[9px] px-1 py-0.2 bg-void border border-hairline text-fog rounded">
                      SPOT
                    </span>
                  </div>
                  <div className="text-[11px] text-fog">{m.name || "Spot Pair"}</div>
                </div>
              </div>

              <span className="text-right font-medium text-bone">
                ${m.lastPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>

              <span
                className={cn(
                  "flex items-center justify-end gap-1 font-semibold text-right",
                  isPositive ? "text-bid" : "text-ask"
                )}
              >
                {isPositive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                {isPositive ? "+" : ""}
                {m.change24h.toFixed(2)}%
              </span>

              <span className="text-right text-fog">
                ${m.high24h?.toFixed(2) || "—"}
              </span>

              <span className="text-right text-fog">
                ${m.low24h?.toFixed(2) || "—"}
              </span>

              <span className="text-right text-bone/90">
                ${(m.volume24h / 1000000).toFixed(2)}M
              </span>

              <div className="flex justify-end">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate("/trade");
                  }}
                  className="px-3 py-1 text-[11px] font-semibold text-bone bg-signal-muted hover:bg-signal text-signal hover:text-bone rounded transition-colors focus-visible:ring-1 focus-visible:ring-signal"
                >
                  Trade →
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}