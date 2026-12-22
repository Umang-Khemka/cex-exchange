import { cancelOrder, placeOrder } from "./engine.js";
import { dbQueue } from "./queue.js";
import { store } from "./store.js";
import { tickerChanged } from "./ticker.js";
import { wsManager } from "./websocket.js";
import type { DbJob, NewOrder } from "../types/index.js";

// The one way to place or cancel an order, for people and for the simulation:
// match in memory, queue the save, and tell everyone watching.

const save = (job: DbJob) => dbQueue.add(job.type, job);

export const broadcastBook = (market: string) =>
  wsManager.broadcastOrderbook(market, store.publicOrderbook(market));

/** Throws OrderRejected if it can't be accepted. `saved` resolves once the write is safely queued. */
export function submitOrder(input: Omit<NewOrder, "orderId">, { broadcast = true } = {}) {
  const ts = Date.now();
  const result = placeOrder({ ...input, orderId: store.generateOrderId() });
  // Queued in the same tick as the match, so writes keep the matching order.
  const saved = save({ type: "PLACE_ORDER", data: { ...result, ts } });

  for (const trade of result.trades) wsManager.broadcastTrade(input.market, { ...trade, side: input.side, ts });
  if (result.trades.length > 0) tickerChanged(input.market);
  if (broadcast) broadcastBook(input.market);
  return { ...result, saved };
}

/** Null if the order is no longer open. */
export function submitCancel(orderId: number, userId: number, { broadcast = true } = {}) {
  // The book in memory is always current; the database can be a moment behind.
  const cancelled = cancelOrder(orderId, userId);
  if (!cancelled) return null;
  const saved = save({ type: "CANCEL_ORDER", data: { orderId, balance: cancelled.balance } });
  if (broadcast) broadcastBook(cancelled.market);
  return { saved };
}
