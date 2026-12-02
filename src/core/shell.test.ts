import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_SETTINGS as s, MIN } from "./schema.ts";
import { formatClock, modeLine, roundDots, tabTitle } from "./shell.ts";
import { advance, freshSession, nextModeOf, pause, setMode, start } from "./timer.ts";

test("clock format rounds seconds up and holds two-digit minutes", () => {
  assert.equal(formatClock(25 * MIN), "25:00");
  assert.equal(formatClock(25 * MIN - 1), "25:00");
  assert.equal(formatClock(24 * MIN + 59_001), "25:00");
  assert.equal(formatClock(59_000), "00:59");
  assert.equal(formatClock(1), "00:01");
  assert.equal(formatClock(0), "00:00");
  assert.equal(formatClock(-5), "00:00");
  assert.equal(formatClock(120 * MIN), "120:00");
});

test("tab title: the time while running or paused, the name when idle", () => {
  const idle = freshSession(s, "a-1");
  assert.equal(tabTitle(idle, 0), "Nook");
  const run = start(idle, 0);
  assert.equal(tabTitle(run, 61_000), "23:59 · Focus");
  assert.equal(tabTitle(pause(run, 61_000), 999 * MIN), "23:59 · Paused");
  assert.equal(tabTitle(start(freshSession(s, "b-1", "long"), 0), 0), "15:00 · Long break");
});

test("round and break selection: rounds 1–3 lead to short breaks, round 4 to the long one", () => {
  const picks = [1, 2, 3, 4].map((round) => nextModeOf({ mode: "focus", round }, s).mode);
  assert.deepEqual(picks, ["short", "short", "short", "long"]);
  assert.deepEqual(nextModeOf({ mode: "short", round: 2 }, s), { mode: "focus", round: 3 });
  assert.deepEqual(nextModeOf({ mode: "long", round: 4 }, s), { mode: "focus", round: 1 });
  assert.equal(nextModeOf({ mode: "focus", round: 2 }, { ...s, roundsBeforeLongBreak: 2 }).mode, "long");
});

test("round dots fill as the cycle goes and reset after the long break", () => {
  let t = freshSession({ ...s, autoStartBreaks: false }, "a-1");
  const seen: string[] = [];
  for (let i = 0; i < 9; i++) {
    const { done, total } = roundDots(t, s);
    seen.push(`${t.mode[0]}${done}/${total}`);
    t = advance(t, { ...s, autoStartBreaks: false }, 0);
  }
  assert.deepEqual(seen, ["f0/4", "s1/4", "f1/4", "s2/4", "f2/4", "s3/4", "f3/4", "l4/4", "f0/4"]);
});

test("mode switching from the menu: idle at full length, round kept, line follows", () => {
  const t = start({ ...freshSession(s, "a-1"), round: 3 }, 0);
  const brk = setMode(t, s, "short", MIN);
  assert.equal(brk.status, "idle");
  assert.equal(brk.remaining, 5 * MIN);
  assert.equal(brk.round, 3);
  assert.equal(brk.id, "a-2");
  assert.equal(modeLine(brk, s), "Short break");
  const back = setMode(brk, s, "focus", MIN);
  assert.equal(modeLine(back, s), "Focus · 3 of 4");
  assert.equal(modeLine(pause(start(back, 0), 1000), s), "Paused");
  assert.equal(modeLine(setMode(back, s, "long", MIN), s), "Long break");
});
