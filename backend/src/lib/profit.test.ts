import assert from "node:assert/strict";
import { test } from "node:test";
import { summarizeTrades, type Trade } from "./profit.js";

const buy = (price: number, qty: number, fee = 0): Trade => ({ side: "BUY", price, qty, fee, feeAsset: "SOL" });
const sell = (price: number, qty: number, fee = 0): Trade => ({ side: "SELL", price, qty, fee, feeAsset: "USD" });
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`);

test("buying books nothing and keeps the cost", () => {
  const r = summarizeTrades([buy(100, 1), buy(200, 1)]);
  near(r.booked, 0);
  near(r.bought, 2);
  near(r.cost, 300);
});

test("selling part books profit against the average price", () => {
  const r = summarizeTrades([buy(100, 1), buy(200, 1), sell(180, 1)]);
  near(r.booked, 30);
  near(r.bought, 1);
  near(r.cost, 150);
});

test("fees on both sides count", () => {
  const r = summarizeTrades([buy(100, 1, 0.01), sell(110, 0.99, 1)]);
  near(r.booked, 110 * 0.99 - 1 - 100);
  near(r.bought, 0);
  near(r.cost, 0);
});

test("coins without a buy price book nothing", () => {
  const r = summarizeTrades([sell(150, 1, 0.15), buy(154.8, 0.683716, 0.00136743)]);
  near(r.booked, 0);
  near(r.bought, 0.68234857);
  near(r.usd, 149.85 - 154.8 * 0.683716);
});

test("a sale bigger than what was bought only books the bought part", () => {
  const r = summarizeTrades([buy(100, 1), sell(120, 3)]);
  near(r.booked, 20);
  near(r.bought, 0);
  near(r.qty, -2);
});

test("booked plus open equals the total when every coin was bought", () => {
  const r = summarizeTrades([buy(100, 2, 0.004), sell(90, 0.5, 0.09), buy(95, 1, 0.002), sell(130, 1.2, 0.3)]);
  near(r.booked + r.bought * 111 - r.cost, r.usd + r.qty * 111);
});
