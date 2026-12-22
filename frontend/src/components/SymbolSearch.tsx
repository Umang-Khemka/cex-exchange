import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { formatPercent, formatPrice } from "../lib/format";
import type { Ticker } from "../types";
import { useMarketStore } from "../store/marketStore";
import { useUiStore } from "../store/uiStore";
import { CoinBadge } from "./CoinBadge";
import { Dialog } from "./Dialog";

export function SymbolSearch({ initial = "" }: { initial?: string }) {
  const navigate = useNavigate();
  const closeDialog = useUiStore((s) => s.closeDialog);
  const { markets, tickers } = useMarketStore();
  const [query, setQuery] = useState(initial);
  const [active, setActive] = useState(0);

  const term = query.trim().toLowerCase();
  const results = markets.filter((m) => `${m.baseAsset}/${m.quoteAsset} ${m.name}`.toLowerCase().includes(term));

  const choose = (symbol: string) => {
    navigate(`/trade/${symbol}`);
    closeDialog();
  };

  return (
    <Dialog title="Find a market" onClose={closeDialog} width={520}>
      <div className="px-6 pt-3">
        <div className="field">
          <Search size={16} className="text-dim" />
          <input
            value={query}
            aria-label="Search by symbol or name"
            placeholder="Symbol or name"
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && results[active]) choose(results[active].symbol);
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                const step = e.key === "ArrowDown" ? 1 : -1;
                setActive((i) => Math.max(0, Math.min(results.length - 1, i + step)));
              }
            }}
          />
        </div>
      </div>
      <ul className="max-h-[50vh] overflow-y-auto p-3">
        {results.map((m, i) => (
          <li key={m.symbol}>
            <button
              type="button"
              onClick={() => choose(m.symbol)}
              onMouseEnter={() => setActive(i)}
              className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left ${i === active ? "bg-raised" : ""}`}
            >
              <CoinBadge asset={m.baseAsset} />
              <span className="w-24 font-medium">{m.baseAsset}/{m.quoteAsset}</span>
              <span className="flex-1 text-dim">{m.name}</span>
              <span>{formatPrice(tickers[m.symbol]?.lastPrice)}</span>
              <Change ticker={tickers[m.symbol]} />
            </button>
          </li>
        ))}
        {results.length === 0 && <li className="px-5 py-6 text-dim">No market matches “{query}”.</li>}
      </ul>
    </Dialog>
  );
}

function Change({ ticker }: { ticker?: Ticker }) {
  if (!ticker?.lastPrice) return <span className="w-16 text-right text-dim">–</span>;
  const { change24h } = ticker;
  const tone = change24h > 0 ? "text-up" : change24h < 0 ? "text-down" : "text-dim";
  return <span className={`w-16 text-right ${tone}`}>{formatPercent(change24h)}</span>;
}
