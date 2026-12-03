import assert from "node:assert/strict";
import test from "node:test";
import { LANTERN_REST, STOVE_REST, story } from "./story.ts";

test("cabin focus curves stay normalized and move in the intended direction", () => {
  const start = story(0, 0, {});
  const end = story(1, 0, {});
  assert.equal(start.stove, STOVE_REST);
  assert.ok(start.stove > 0.55 && start.stove < 0.7);
  assert.equal(end.night, 1);
  assert.ok(end.stove > 0 && end.stove < 0.2);
  assert.equal(end.snow, 1);
  assert.equal(end.drift, 1);
  let previous = start;
  for (let i = 1; i <= 20; i++) {
    const frame = story(i / 20, 0, {});
    for (const value of Object.values(frame)) assert.ok(value >= 0 && value <= 1);
    for (const key of ["night","moon","snow","drift","window","petSleep"] as const) assert.ok(frame[key] >= previous[key], key);
    for (const key of ["stove"] as const) assert.ok(frame[key] <= previous[key], key);
    previous = frame;
  }
  const middle = story(0.5, 0, {});
  assert.ok(middle.night > start.night && middle.night < end.night);
});

test("cabin settles into its break and responds to touched objects", () => {
  const end = story(1, 0, {});
  const rest = story(1, 1, {});
  // the break warms the stove back to its resting burn, the lantern to a low glow, the kettle boils
  assert.deepEqual([rest.stove, rest.lantern, rest.steam, rest.petSleep], [STOVE_REST, LANTERN_REST, 1, 0]);
  assert.ok(rest.snow < end.snow);
  assert.equal(rest.drift, end.drift);
  const touched = story(1, 0, { stove: true, lantern: true, window: true, pet: true });
  assert.deepEqual([touched.stove, touched.lantern, touched.windowOpen, touched.pet, touched.petSleep], [1, 1, 1, 1, 0]);
  assert.ok(touched.window > end.window);
});

test("every object makes a clear jump in every mode: focus start and end, mid-break, break end", () => {
  for (const [p, r] of [[0, 0], [1, 0], [0.5, 1], [1, 1], [0.3, 0.5]] as const) {
    const off = story(p, r, {});
    const on = story(p, r, { stove: true, lantern: true, window: true, pet: true });
    assert.ok(on.stove - off.stove >= 0.3, `stove at p=${p} rest=${r}: ${off.stove} → ${on.stove}`);
    assert.ok(on.lantern - off.lantern >= 0.5, `lantern at p=${p} rest=${r}: ${off.lantern} → ${on.lantern}`);
    assert.equal(on.windowOpen - off.windowOpen, 1);
    assert.equal(on.pet - off.pet, 1);
  }
});

test("stoking at the very start of a focus is a clear jump, not a no-op", () => {
  const idle = story(0, 0, {});
  const stoked = story(0, 0, { stove: true });
  assert.equal(stoked.stove, 1);
  assert.ok(stoked.stove - idle.stove >= 0.3, `stoke delta ${stoked.stove - idle.stove}`);
});
