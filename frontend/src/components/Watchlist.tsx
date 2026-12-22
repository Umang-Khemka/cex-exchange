import { Link } from "react-router-dom";
import { formatPercent, formatPrice } from "../lib/format";
import { useMarketStore } from "../store/marketStore";

export function Watchlist({ current }: { current: string }) {
  const { markets, tickers } = useMarketStore();
  return (
    <nav aria-label="Markets" className="panel shrink-0 py-1">
      <div className="flex px-3 py-1.5 text-dim">
        <span className="flex-1">Market</span>
        <span className="w-24 text-right">Last</span>
        <span className="w-20 text-right">24h</span>
      </div>
      {markets.map((m) => {
        const ticker = tickers[m.symbol];
        const traded = ticker?.lastPrice != null;
        const change = ticker?.change24h ?? 0;
        return (
          <Link
            key={m.symbol}
            to={`/trade/${m.symbol}`}
            aria-current={m.symbol === current ? "page" : undefined}
            className="flex items-center px-3 py-1.5 hover:bg-raised aria-[current=page]:bg-raised"
          >
            <span className="flex-1 truncate font-medium">
              {m.baseAsset} <span className="font-normal text-dim">{m.name}</span>
            </span>
            <span className="w-24 text-right">{formatPrice(ticker?.lastPrice)}</span>
            <span className={`w-20 text-right ${!traded || !change ? "text-dim" : change > 0 ? "text-up" : "text-down"}`}>
              {traded ? formatPercent(change) : "–"}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
