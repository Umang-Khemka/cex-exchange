export interface Trade {
  side: "BUY" | "SELL";
  price: number;
  qty: number;
  fee: number;
  feeAsset: string;
}

/**
 * What a user's trades in one market add up to, oldest trade first, after fees.
 * Coins that were not bought here (starting or test funds) have no buy price, so selling
 * them books no profit. A sale uses up bought coins first, at their average price.
 */
export function summarizeTrades(trades: Trade[]) {
  let usd = 0;    // dollars received minus dollars spent
  let qty = 0;    // coins received minus coins sold
  let bought = 0; // bought coins still held
  let cost = 0;   // what those coins cost
  let booked = 0; // profit from bought coins that were sold

  for (const t of trades) {
    const usdFee = t.feeAsset === "USD" ? t.fee : 0;
    const coinFee = t.feeAsset === "USD" ? 0 : t.fee;
    if (t.side === "BUY") {
      const paid = t.price * t.qty + usdFee;
      const got = t.qty - coinFee;
      usd -= paid;
      qty += got;
      cost += paid;
      bought += got;
    } else {
      const received = t.price * t.qty - usdFee;
      const gone = t.qty + coinFee;
      usd += received;
      qty -= gone;
      const sold = Math.min(gone, bought);
      if (sold > 0) {
        const soldCost = cost * (sold / bought);
        booked += received * (sold / gone) - soldCost;
        bought -= sold;
        cost -= soldCost;
      }
    }
    // Amounts have 8 decimals, so anything smaller is a rounding leftover.
    if (bought < 5e-9) bought = cost = 0;
  }
  return { usd, qty, bought, cost, booked };
}
