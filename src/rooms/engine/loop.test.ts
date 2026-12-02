import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_SETTINGS, MIN } from "../../core/schema.ts";
import { freshSession, pause, start } from "../../core/timer.ts";
import { story } from "../cabin/story.ts";
import { ROOM_EASE_MS } from "./ease.ts";
import { createFollower, frameOf, targetsOf } from "./loop.ts";

const focus = freshSession(DEFAULT_SETTINGS, "s1-1");
const T = 1_000_000;

test("focus drives p, a pause holds it, and a break relaxes the room back toward dusk", () => {
  assert.deepEqual(targetsOf(focus, T), { p: 0, rest: 0, paused: 0 });
  const running = start(focus, T);
  const half = T + 12.5 * MIN;
  assert.equal(targetsOf(running, half).p, 0.5);
  const held = pause(running, half);
  assert.deepEqual(targetsOf(held, half + 10 * MIN), { p: 0.5, rest: 0, paused: 1 });
  const brk = freshSession(DEFAULT_SETTINGS, "s1-2", "short");
  assert.deepEqual(targetsOf(brk, T), { p: 1, rest: 1, paused: 0 }); // waiting to start: still night, relaxed
  const b = start(brk, T);
  assert.equal(targetsOf(b, T).p, 1);
  assert.equal(targetsOf(b, T + 5 * MIN).p, 0); // the break's end meets the next focus at dusk
});

test("the follower passes steady drift straight through and eases a jump within the ease time", () => {
  const f = createFollower();
  assert.equal(f.step({ p: 0.3 }, 0).p, 0.3);
  assert.equal(f.step({ p: 0.305 }, 33).p, 0.305); // a running session's drift
  // a restart: back to 0, gliding without overshoot
  let prev = f.step({ p: 0 }, 100).p;
  assert.equal(prev, 0.305);
  for (let t = 150; t < 100 + ROOM_EASE_MS; t += 50) {
    const shown = f.step({ p: 0 }, t).p;
    assert.ok(shown <= prev && shown >= 0);
    prev = shown;
  }
  assert.equal(f.step({ p: 0 }, 100 + ROOM_EASE_MS).p, 0);
  // instant: a still frame shows the target at once
  assert.equal(f.step({ p: 1 }, 2000, true).p, 1);
});

test("the frame is the room's story with object defaults, plus paused", () => {
  const room = { story, objects: [{ id: "stove", label: "", on: "", off: "", anchor: "stove", initial: false }] };
  const end = frameOf(room, { p: 1, rest: 0, paused: 0 }, {});
  assert.ok(end.stove < 0.3 && end.night === 1);
  assert.equal(frameOf(room, { p: 1, rest: 0, paused: 0 }, { stove: true }).stove, 1);
  assert.equal(frameOf(room, { p: 0.5, rest: 0, paused: 1 }, {}).paused, 1);
  assert.ok(frameOf(room, { p: 1, rest: 1, paused: 0 }, {}).lantern > 0); // a break glows the lantern low
  assert.equal(frameOf(room, { p: 1, rest: 1, paused: 0 }, { lantern: true }).lantern, 1);
});
