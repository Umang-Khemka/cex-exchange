import assert from "node:assert/strict";
import { test } from "node:test";
import { historyLimit } from "./historyLimit.js";

test("history limit is always between 1 and 500", () => {
  assert.equal(historyLimit("100"), 100);
  assert.equal(historyLimit("9999"), 500);
  for (const bad of [undefined, "", "0", "-5", "1.5", "abc", ["1", "2"]]) assert.equal(historyLimit(bad), 50);
});
