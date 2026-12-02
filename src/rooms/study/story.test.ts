import assert from "node:assert/strict";
import test from "node:test";
import { story } from "./story.ts";

test("study focus curves stay normalized and move in the intended direction", () => {
  const start = story(0, 0, {});
  const end = story(1, 0, {});
  assert.equal(start.candle, 1);
  assert.equal(start.rain, 1);
  assert.equal(end.night, 1);
  assert.equal(end.city, 0);
  assert.equal(end.rain, 0.25);
  assert.ok(end.candleHeight > 0 && end.candleHeight < 0.2);
  let previous = start;
  for (let i = 1; i <= 20; i++) {
    const frame = story(i / 20, 0, {});
    for (const value of Object.values(frame)) assert.ok(value >= 0 && value <= 1);
    for (const key of ["night"] as const) assert.ok(frame[key] >= previous[key], key);
    for (const key of ["candle","candleHeight","city","rain","steam","window"] as const) assert.ok(frame[key] <= previous[key], key);
    previous = frame;
  }
  const middle = story(0.5, 0, {});
  assert.ok(middle.night > start.night && middle.night < end.night);
});

test("study settles into its break and responds to touched objects", () => {
  const end = story(1, 0, {});
  const rest = story(1, 1, {});
  assert.deepEqual([rest.lamp, rest.windowOpen, rest.steam, rest.candle], [1, 1, 1, 0]);
  assert.ok(rest.rain < end.rain);
  assert.equal(rest.candleHeight, end.candleHeight);
  const touched = story(1, 0, { lamp: true, window: true });
  assert.deepEqual([touched.lamp, touched.windowOpen], [1, 1]);
  assert.ok(touched.window > end.window);
});
