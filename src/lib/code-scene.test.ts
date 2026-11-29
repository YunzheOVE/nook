import { test } from "node:test";
import assert from "node:assert/strict";
import { nightAt } from "./code-scene.ts";

test("nightAt: day at noon, night at midnight, in between at dusk and dawn", () => {
  assert.equal(nightAt(12), 0);
  assert.equal(nightAt(0), 1);
  assert.equal(nightAt(22), 1);
  assert.ok(nightAt(17.5) > 0.3 && nightAt(17.5) < 0.7);
  assert.ok(nightAt(7) > 0.3 && nightAt(7) < 0.7);
});

test("nightAt never jumps between hours", () => {
  for (let h = 0; h < 24; h += 0.25) assert.ok(Math.abs(nightAt(h + 0.25) - nightAt(h)) < 0.15, `jump at ${h}`);
});
