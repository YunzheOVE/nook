import assert from "node:assert/strict";
import test from "node:test";
import { story } from "./story.ts";

test("greenhouse focus curves stay normalized and move in the intended direction", () => {
  const start = story(0, 0, {});
  const end = story(1, 0, {});
  assert.equal(start.sun, 0);
  assert.equal(start.tea, 1);
  assert.equal(end.sun, 1);
  assert.equal(end.tea, 0);
  assert.ok(end.mist < 0.1);
  let previous = start;
  for (let i = 1; i <= 20; i++) {
    const frame = story(i / 20, 0, {});
    for (const value of Object.values(frame)) assert.ok(value >= 0 && value <= 1);
    for (const key of ["sun","window"] as const) assert.ok(frame[key] >= previous[key], key);
    for (const key of ["night","mist","tea","steam"] as const) assert.ok(frame[key] <= previous[key], key);
    previous = frame;
  }
  const middle = story(0.5, 0, {});
  assert.ok(middle.sun > start.sun && middle.sun < end.sun);
});

test("greenhouse settles into its break and responds to touched objects", () => {
  const end = story(1, 0, {});
  const rest = story(1, 1, {});
  assert.deepEqual([rest.kettle, rest.windowOpen, rest.steam], [1, 1, 1]);
  assert.equal(rest.sun, end.sun);
  const touched = story(1, 0, { kettle: true, window: true });
  assert.deepEqual([touched.kettle, touched.windowOpen, touched.steam], [1, 1, 1]);
});
