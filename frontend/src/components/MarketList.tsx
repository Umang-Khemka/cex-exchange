import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { exchange } from "../api/exchange";
import { formatPercent, formatPrice } from "../lib/format";
import { useMarketStore } from "../store/marketStore";
import { CoinBadge } from "./CoinBadge";

const REFRESH_MS = 5 * 60_000;

/** Every market with its last 24 hours, one click away. */
export function MarketList({ current }: { current: string }) {
  const { markets, tickers } = useMarketStore();
  const [history, setHistory] = useState<Record<string, number[]>>({});

  useEffect(() => {
    const load = () => markets.forEach(async ({ symbol }) => {
      try {
        const bars = await exchange.candles(symbol, "1h", 24);
        setHistory((h) => ({ ...h, [symbol]: bars.map((b) => b.close) }));
      } catch {
        // The list still works without the small charts.
      }
    });
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => clearInterval(timer);
  }, [markets]);

  return (
    <nav aria-label="Markets" className="panel flex min-h-0 flex-1 flex-col p-2">
      <h2 className="px-2 pt-1.5 pb-1.5 font-semibold">Markets</h2>
      <ul className="min-h-0 flex-1 overflow-y-auto [scrollbar-width:none]">
        {markets.map((m) => {
          const ticker = tickers[m.symbol];
          const price = ticker?.lastPrice ?? null;
          const change = price === null ? 0 : ticker.change24h;
          const tone = change > 0 ? "text-up" : change < 0 ? "text-down" : "text-dim";
          // The last point follows the live price.
          const points = [...(history[m.symbol] ?? []).slice(0, -1), ...(price === null ? [] : [price])];
          return (
            <li key={m.symbol}>
              <Link
                to={`/trade/${m.symbol}`}
                aria-current={m.symbol === current ? "page" : undefined}
                className="flex h-[52px] items-center gap-2.5 rounded-md px-2 transition-colors hover:bg-raised aria-[current=page]:bg-raised"
              >
                <CoinBadge asset={m.baseAsset} size={30} />
                <span className="w-20 min-w-0">
                  <span className="block leading-tight font-semibold">{m.baseAsset}</span>
                  <span className="block truncate text-xs text-dim">{m.name}</span>
                </span>
                <span className={`h-7 min-w-0 flex-1 ${tone}`}><Sparkline points={points} /></span>
                <span className="w-20 text-right">
                  <span className="block leading-tight font-medium">{formatPrice(price)}</span>
                  <span className={`block text-xs ${tone}`}>{price === null ? "–" : formatPercent(change)}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function Sparkline({ points }: { points: number[] }) {
  if (points.length < 3) return null;
  const low = Math.min(...points);
  const range = Math.max(...points) - low || 1;
  const line = points.map((p, i) => `${(i / (points.length - 1)) * 100},${27 - ((p - low) / range) * 26}`).join(" ");
  return (
    <svg viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true" className="h-full w-full overflow-visible">
      <polyline
        points={line} fill="none" stroke="currentColor" strokeWidth={1.5}
        strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
