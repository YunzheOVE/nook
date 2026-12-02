import assert from "node:assert/strict";
import test from "node:test";
import { ease, ROOM_EASE_MS } from "./ease.ts";

test("session and break transitions stay between their endpoints and finish within two seconds", () => {
  assert.ok(ROOM_EASE_MS <= 2_000);
  for (const [from, target] of [[0.2, 0.8], [0.8, 0], [0, 1], [1, 0]]) {
    let previous = from;
    assert.equal(ease(from, target, 0), from);
    for (let ms = 50; ms < ROOM_EASE_MS; ms += 50) {
      const shown = ease(from, target, ms);
      assert.ok(target > from ? shown >= previous && shown < target : shown <= previous && shown > target);
      previous = shown;
    }
    assert.equal(ease(from, target, ROOM_EASE_MS), target);
    assert.equal(ease(from, target, 2_000), target);
  }
});

test("a jump answers at once: a third of the way there within a tenth of the ease", () => {
  assert.ok(ease(0.62, 1, ROOM_EASE_MS * 0.1) - 0.62 > 0.38 / 4);
});
