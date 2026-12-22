export interface Quote {
  side:  "BUY" | "SELL";
  price: number;
}

/** The nth price step, without float noise. */
const stepPrice = (n: number, tick: number) => Number((n * tick).toFixed(4));

/**
 * What the market maker should change so that `levels` prices are quoted on each
 * side of `fair`. Quotes that are still in range stay, so little changes per step.
 */
export function planQuotes<T extends Quote>(fair: number, tick: number, levels: number, current: T[]) {
  const firstBid = Math.ceil(fair / tick - 0.25) - 1; // always below fair
  const firstAsk = Math.max(Math.floor(fair / tick + 0.25) + 1, firstBid + 1); // always above fair

  const wanted = new Map<string, Quote & { depth: number }>();
  for (let depth = 0; depth < levels; depth++) {
    for (const [side, n] of [["BUY", firstBid - depth], ["SELL", firstAsk + depth]] as const) {
      if (n > 0) wanted.set(`${side}:${stepPrice(n, tick)}`, { side, price: stepPrice(n, tick), depth });
    }
  }

  const cancel: T[] = [];
  for (const quote of current) {
    if (!wanted.delete(`${quote.side}:${quote.price}`)) cancel.push(quote);
  }
  return { cancel, place: [...wanted.values()] };
}
