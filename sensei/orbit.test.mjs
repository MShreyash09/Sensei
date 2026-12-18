import test from "node:test";
import assert from "node:assert/strict";
import { orbit, advance } from "./src/lib/orbit.ts";
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.001);
const base = orbit(1, 2);
test("Earth at 7000 km from center", () => {
  const o = orbit(1, 7000 / 6371);
  close(o.speed, 7.546);
  close(o.minutes, 97.142);
  close(o.gravity, 8.135);
});
test("quadrupling mass halves period", () => {
  const o = orbit(4, 2);
  close(o.minutes, base.minutes / 2);
  close(o.speed, 2 * base.speed);
  close(o.gravity, 4 * base.gravity);
});
test("double radius quarters acceleration", () => {
  const o = orbit(1, 4);
  close(o.gravity, base.gravity / 4);
  close(o.minutes, base.minutes * Math.sqrt(8));
});
test("invalid inputs", () => {
  for (const x of [0, -1, NaN, Infinity]) {
    assert.throws(() => orbit(x, 1));
    assert.throws(() => orbit(1, x));
  }
});
test("frame independent, pause and wrap", () => {
  close(advance(90, 0, 120), 90);
  close(advance(270, 1, 120), 0);
  close(advance(advance(0, 0.5, 120), 0.5, 120), 90);
});
