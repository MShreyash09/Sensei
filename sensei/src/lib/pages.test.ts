// Run: node --experimental-strip-types --test src/lib/pages.test.ts
import assert from "node:assert/strict";
import { test } from "node:test";
import { paginate, placeholders, rowSizes } from "./pages.ts";

const sizes = (n: number, streaming: boolean) =>
  paginate(Array.from({ length: n }, (_, i) => i), streaming).map((p) => p.length);

test("finished answers balance 4-6 panels per page", () => {
  assert.deepEqual(sizes(8, false), [4, 4]);
  assert.deepEqual(sizes(9, false), [5, 4]);
  assert.deepEqual(sizes(12, false), [6, 6]);
  assert.deepEqual(sizes(5, false), [5]);
  assert.deepEqual(sizes(0, false), []);
});

test("streaming fills pages in order so arrived panels stay put", () => {
  assert.deepEqual(sizes(7, true), [6, 1]);
  assert.deepEqual(paginate([1, 2, 3, 4, 5, 6, 7, 8], false).flat(), [1, 2, 3, 4, 5, 6, 7, 8]);
});

test("row templates hold every panel", () => {
  for (let n = 1; n <= 6; n++) assert.equal(rowSizes(n).reduce((a, b) => a + b, 0), n);
});

test("placeholders hold the usual 8 slots while streaming, then one until the cap", () => {
  assert.equal(placeholders(0, true), 8);
  assert.equal(placeholders(3, true), 5);
  assert.equal(placeholders(8, true), 1);
  assert.equal(placeholders(11, true), 1);
  assert.equal(placeholders(12, true), 0);
  assert.equal(placeholders(3, false), 0);
});
