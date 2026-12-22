import assert from "node:assert/strict";
import { test } from "node:test";
import { combineBars, randomBars } from "./history.js";
import { planQuotes } from "./quotes.js";

test("quotes surround the fair price and never cross", () => {
  for (let i = 0; i < 2000; i++) {
    const fair = 100 + Math.random() * 10;
    const { place, cancel } = planQuotes(fair, 0.05, 15, []);
    const bids = place.filter((q) => q.side === "BUY").map((q) => q.price);
    const asks = place.filter((q) => q.side === "SELL").map((q) => q.price);
    assert.equal(cancel.length, 0);
    assert.equal(bids.length, 15);
    assert.equal(asks.length, 15);
    assert.ok(Math.max(...bids) < Math.min(...asks));
    assert.ok(Math.min(...asks) - Math.max(...bids) < 0.16);
  }
});

test("a small move only changes the edges of the book", () => {
  const first = planQuotes(100.02, 0.05, 15, []).place;
  assert.deepEqual(planQuotes(100.02, 0.05, 15, first), { cancel: [], place: [] });
  const next = planQuotes(100.07, 0.05, 15, first);
  assert.ok(next.cancel.length <= 2 && next.place.length <= 2);
});

test("made-up history is continuous and ends on the current price", () => {
  const minute = 60_000;
  const bars = randomBars({ start: 0, stepMs: minute, count: 600, endPrice: 155, volatility: 0.001, volume: 1000 });
  assert.ok(Math.abs(bars[bars.length - 1].close - 155) < 1e-9);
  bars.forEach((b, i) => {
    assert.ok(b.low <= Math.min(b.open, b.close) && b.high >= Math.max(b.open, b.close) && b.volume > 0);
    if (i > 0) assert.ok(Math.abs(b.open - bars[i - 1].close) < 1e-9);
  });
  const hours = combineBars(bars, 60 * minute);
  assert.equal(hours.length, 10);
  assert.equal(hours[0].open, bars[0].open);
  assert.equal(hours[0].close, bars[59].close);
  assert.equal(hours[0].high, Math.max(...bars.slice(0, 60).map((b) => b.high)));
});
