import { useAccountStore } from "../store/accountStore";
import { useMarketStore } from "../store/marketStore";

/** Values the user's assets at the last traded price. Assets that never traded have no value yet. */
export function usePortfolio() {
  const { balances, positions } = useAccountStore();
  const { markets, tickers } = useMarketStore();

  const marketOf = (asset: string) => markets.find((m) => m.baseAsset === asset && m.quoteAsset === "USD");

  const usdValue = (asset: string, qty: number): number | null => {
    if (asset === "USD") return qty;
    const market = marketOf(asset);
    const price = market && tickers[market.symbol]?.lastPrice;
    return price ? qty * price : null;
  };

  /**
   * What trading this asset has earned: dollars received minus dollars spent, plus what the
   * traded coins are worth now. Deposits and test funds are not trades, so they never count.
   */
  const profitOf = (asset: string): number | null => {
    const position = positions[marketOf(asset)?.symbol ?? ""];
    const value = position && usdValue(asset, position.qty);
    return position && value != null ? position.usd + value : null;
  };

  const assets = Object.keys(balances);
  const total = assets.reduce((sum, a) => sum + (usdValue(a, balances[a].available + balances[a].locked) ?? 0), 0);
  const profits = assets.map(profitOf).filter((p) => p !== null);
  const profit = profits.length > 0 ? profits.reduce((a, b) => a + b, 0) : null;
  const putIn = total - (profit ?? 0);
  const percent = profit !== null && putIn > 0 ? (profit / putIn) * 100 : null;

  return { usdValue, profitOf, total, profit, percent };
}
