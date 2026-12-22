import assert from "node:assert/strict";
import crypto from "node:crypto";
import { test } from "node:test";
import { parseRate } from "./fxRate.js";
import { hasValidSignature, toUsd } from "./payments.js";

test("rupees convert to dollars, rounded down to the cent", () => {
  assert.equal(toUsd(850, 85), 10);
  assert.equal(toUsd(1000, 85), 11.76);
  assert.equal(toUsd(928, 92.8), 10);
  assert.equal(toUsd(1000, 92.8), 10.77);
});

test("only a believable exchange rate is accepted", () => {
  assert.equal(parseRate({ rates: { INR: 92.496665 } }), 92.5);
  for (const bad of [null, {}, { rates: {} }, { rates: { INR: 0 } }, { rates: { INR: 9280 } }, { rates: { INR: "x" } }]) {
    assert.equal(parseRate(bad), null);
  }
});

test("only the right secret and body pass the signature check", () => {
  const sign = (body: string, secret: string) => crypto.createHmac("sha256", secret).update(body).digest("hex");
  assert.ok(hasValidSignature("order|pay", sign("order|pay", "s"), "s"));
  assert.ok(!hasValidSignature("order|pay", sign("order|pay", "other"), "s"));
  assert.ok(!hasValidSignature("order|other", sign("order|pay", "s"), "s"));
  for (const bad of [undefined, "", "abc", ["x"]]) assert.ok(!hasValidSignature("order|pay", bad, "s"));
});
