import assert from "node:assert/strict";
import { test } from "node:test";
import { canAddTestFunds } from "./testFunds.js";

test("only one account can add test funds", () => {
  const { NODE_ENV, TEST_FUNDS_EMAIL } = process.env;
  delete process.env.TEST_FUNDS_EMAIL;
  process.env.NODE_ENV = "development";
  assert.equal(canAddTestFunds("umang@example.com"), true);
  assert.equal(canAddTestFunds("someone@example.com"), false);

  process.env.NODE_ENV = "production";
  assert.equal(canAddTestFunds("umang@example.com"), false);

  process.env.TEST_FUNDS_EMAIL = "someone@example.com";
  assert.equal(canAddTestFunds("someone@example.com"), true);
  assert.equal(canAddTestFunds("umang@example.com"), false);

  for (const [key, value] of Object.entries({ NODE_ENV, TEST_FUNDS_EMAIL })) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});
