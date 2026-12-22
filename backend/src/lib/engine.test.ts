import assert from "node:assert/strict";
import { test } from "node:test";
import { cancelOrder, OrderRejected, placeOrder } from "./engine.js";
import { add } from "./money.js";
import { InMemoryStore } from "./store.js";
import type { OrderSide } from "../types/index.js";

const ALICE = 1;
const BOB = 2;

function setup() {
  const store = new InMemoryStore();
  store.initMarket("sol");
  store.setMarket("sol", { id: 1, baseAsset: "SOL", quoteAsset: "USD" });
  for (const user of [ALICE, BOB]) {
    store.initUserBalance(user, "USD", 1000);
    store.initUserBalance(user, "SOL", 10);
  }
  let id = 0;
  const limit = (userId: number, side: OrderSide, price: number, qty: number) =>
    placeOrder({ orderId: ++id, userId, market: "sol", side, type: "LIMIT", price, qty }, store);
  const market = (userId: number, side: OrderSide, qty: number) =>
    placeOrder({ orderId: ++id, userId, market: "sol", side, type: "MARKET", qty }, store);
  const balance = (userId: number, asset: string) => ({ ...store.getBalance(userId, asset) });
  return { store, limit, market, balance };
}

test("a buyer pays the fee in the coin and a seller in USD", () => {
  const { limit, balance } = setup();
  limit(BOB, "SELL", 100, 1);
  const result = limit(ALICE, "BUY", 100, 1);

  assert.equal(result.order.status, "FILLED");
  assert.deepEqual(balance(ALICE, "SOL"), { available: 10.998, locked: 0 }); // 0.2% of 1 SOL
  assert.deepEqual(balance(ALICE, "USD"), { available: 900, locked: 0 });
  assert.deepEqual(balance(BOB, "USD"), { available: 1099.9, locked: 0 }); // 0.1% of $100
  assert.deepEqual(balance(BOB, "SOL"), { available: 9, locked: 0 });
});

test("a sell that matches a waiting buy is recorded on the right sides", () => {
  const { limit, balance } = setup();
  limit(BOB, "BUY", 100, 1);
  const { fills } = limit(ALICE, "SELL", 100, 1);

  const [maker, taker] = fills;
  assert.deepEqual([maker.userId, maker.side, maker.fee, maker.feeAsset], [BOB, "BUY", 0.001, "SOL"]);
  assert.deepEqual([taker.userId, taker.side, taker.fee, taker.feeAsset], [ALICE, "SELL", 0.2, "USD"]);
  assert.deepEqual(balance(BOB, "SOL"), { available: 10.999, locked: 0 });
  assert.deepEqual(balance(ALICE, "USD"), { available: 1099.8, locked: 0 });
});

test("a better price than the limit leaves nothing locked", () => {
  const { limit, balance } = setup();
  limit(BOB, "SELL", 90, 1);
  limit(ALICE, "BUY", 100, 1);
  assert.deepEqual(balance(ALICE, "USD"), { available: 910, locked: 0 });
});

test("a partly filled order keeps only the rest locked, and cancelling releases it", () => {
  const { store, limit, balance } = setup();
  limit(BOB, "SELL", 90, 1);
  const { order } = limit(ALICE, "BUY", 100, 3);
  assert.equal(order.status, "PARTIALLY_FILLED");
  assert.deepEqual(balance(ALICE, "USD"), { available: 710, locked: 200 });

  assert.equal(cancelOrder(order.id, BOB, store), null); // not Bob's order
  assert.ok(cancelOrder(order.id, ALICE, store));
  assert.equal(cancelOrder(order.id, ALICE, store), null); // only once
  assert.deepEqual(balance(ALICE, "USD"), { available: 910, locked: 0 });
});

test("market orders take the available volume and cancel the rest", () => {
  const { store, limit, market, balance } = setup();
  limit(BOB, "SELL", 100, 1);
  limit(BOB, "SELL", 110, 1);
  const { order } = market(ALICE, "BUY", 5);
  assert.deepEqual([order.status, order.filledQty, order.price], ["CANCELLED", 2, 105]);
  assert.deepEqual(balance(ALICE, "USD"), { available: 790, locked: 0 });
  assert.equal(store.getOrderbook("sol").bids.length, 0);
});

test("rejected orders change nothing", () => {
  const { store, limit, market, balance } = setup();
  assert.throws(() => market(ALICE, "BUY", 1), OrderRejected); // empty book
  limit(BOB, "SELL", 500, 5);
  assert.throws(() => market(ALICE, "BUY", 5), OrderRejected); // costs $2500
  assert.throws(() => limit(ALICE, "BUY", 500, 5), OrderRejected);
  assert.throws(() => limit(ALICE, "SELL", 1, 11), OrderRejected);
  assert.deepEqual(balance(ALICE, "USD"), { available: 1000, locked: 0 });
  assert.equal(store.getOrderbook("sol").asks[0].qty, 5);
});

test("you never trade with yourself", () => {
  const { limit } = setup();
  limit(ALICE, "SELL", 100, 1);
  assert.equal(limit(ALICE, "BUY", 100, 1).fills.length, 0);
});

test("money is conserved exactly over many random orders", () => {
  const { store, limit, market } = setup();
  let seed = 7;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const totals: Record<string, number> = { USD: 2000, SOL: 20 };
  const replay = new Map<string, { available: number; locked: number }>();
  let trades = 0;

  for (let i = 0; i < 3000; i++) {
    const user = random() < 0.5 ? ALICE : BOB;
    const side = random() < 0.5 ? "BUY" : "SELL";
    const qty = Number((random() * 2 + 0.00001).toFixed(8));
    try {
      const result = random() < 0.2
        ? market(user, side, qty)
        : limit(user, side, Number((95 + random() * 10).toFixed(4)), qty);
      trades += result.trades.length;
      for (const f of result.fills) totals[f.feeAsset] = add(totals[f.feeAsset], -f.fee);
      record(result.balances);
    } catch (error) {
      if (!(error instanceof OrderRejected)) throw error;
    }
    if (random() < 0.3) {
      const open = [...store.getOrderbook("sol").bids, ...store.getOrderbook("sol").asks];
      const pick = open[Math.floor(random() * open.length)];
      if (pick) record([cancelOrder(pick.orderId, pick.userId, store)!.balance]);
    }
  }

  function record(changes: { userId: number; asset: string; available: number; locked: number }[]) {
    for (const c of changes) {
      const key = `${c.userId}:${c.asset}`;
      const b = replay.get(key) ?? { available: c.asset === "USD" ? 1000 : 10, locked: 0 };
      replay.set(key, { available: add(b.available, c.available), locked: add(b.locked, c.locked) });
    }
  }

  assert.ok(trades > 300, `only ${trades} trades`);
  const { bids, asks } = store.getOrderbook("sol");
  for (const asset of ["USD", "SOL"]) {
    let sum = 0;
    for (const user of [ALICE, BOB]) {
      const b = store.getBalance(user, asset);
      assert.ok(b.available >= 0 && b.locked >= 0);
      const reserved = (asset === "USD" ? bids : asks)
        .filter((l) => l.userId === user)
        .reduce((s, l) => add(s, l.locked), 0);
      assert.equal(b.locked, reserved); // locked funds always match open orders
      assert.deepEqual(replay.get(`${user}:${asset}`), b); // what the database is told matches memory
      sum = add(sum, add(b.available, b.locked));
    }
    assert.equal(sum, totals[asset]);
  }
});
