import { test } from "node:test";
import assert from "node:assert/strict";
import { darkness, easeToward, mixHex } from "./room-math.ts";

test("the room darkens with focus progress and lifts on a break", () => {
  const f = { mode: "focus" as const, status: "running" as const };
  assert.ok(darkness(f, 0) < darkness(f, 0.5) && darkness(f, 0.5) < darkness(f, 1));
  assert.equal(darkness(f, 1), 1);
  const b = { mode: "short" as const, status: "running" as const };
  assert.ok(darkness(b, 1) < darkness(b, 0));
  assert.ok(darkness(b, 0) < darkness(f, 0.5));
});

test("the glide settles within 2 s and never overshoots", () => {
  for (const [from, to] of [[0, 1], [1, 0], [0.3, 0.31]]) {
    let v = from;
    let t = 0;
    while (v !== to && t < 5000) {
      v = easeToward(v, to, 33);
      t += 33;
      assert.ok(to > from ? v <= to : v >= to, "no overshoot");
    }
    assert.ok(t <= 2000, `settled in ${t} ms`);
  }
});

test("mixHex blends two inks", () => {
  assert.equal(mixHex("#000000", "#ffffff", 0.5), "#808080");
  assert.equal(mixHex("#1f2547", "#efe6d2", 0), "#1f2547");
  assert.equal(mixHex("#1f2547", "#efe6d2", 2), "#efe6d2");
});
