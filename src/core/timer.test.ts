import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_SETTINGS, MIN, MODES, modeLimitMs, type Mode, type Session } from "./schema.ts";
import {
  adjust, advance, applySettings, canAdjust, focusedAt, freshSession, nextId, pause, progressAt, remainingAt, restart,
  setMode, skip, start, isExpired,
} from "./timer.ts";

const s = DEFAULT_SETTINGS;
const SEC = 1000;
const fresh = (mode: Mode = "focus") => freshSession(s, "x-1", mode);

/** A running or paused session of `mode` with `left` ms remaining at time 0. */
function withLeft(mode: Mode, left: number, status: "running" | "paused"): Session {
  const t = fresh(mode);
  const planned = Math.max(t.plannedMs, left);
  const base = { ...t, plannedMs: planned, remaining: left, focusedMs: planned - left, startedAt: -(planned - left) };
  return status === "running" ? start(base, 0) : { ...base, status: "paused" };
}

test("start, pause and resume keep time from the end timestamp", () => {
  let t = start(fresh(), 0);
  assert.equal(t.startedAt, 0);
  assert.equal(remainingAt(t, 10 * MIN), 15 * MIN); // no ticks in between
  t = pause(t, 10 * MIN);
  assert.equal(remainingAt(t, 99 * MIN), 15 * MIN); // paused time does not move
  t = start(t, 100 * MIN);
  assert.equal(t.startedAt, 0); // resume keeps the original start
  assert.equal(remainingAt(t, 101 * MIN), 14 * MIN);
});

test("focusedMs excludes pauses", () => {
  let t = start(fresh(), 0);
  t = pause(t, 5 * MIN);
  t = start(t, 30 * MIN); // 25 minutes paused
  assert.equal(focusedAt(t, 32 * MIN), 7 * MIN);
  t = pause(t, 33 * MIN);
  assert.equal(t.focusedMs, 8 * MIN);
  assert.equal(focusedAt(start(t, 40 * MIN), 10_000 * MIN), 25 * MIN); // capped at the end
});

test("catching up after sleep: remaining never goes below zero", () => {
  const t = start(fresh(), 0);
  assert.equal(remainingAt(t, 500 * MIN), 0);
  assert.equal(progressAt(t, 500 * MIN), 1);
  assert.equal(focusedAt(t, 500 * MIN), 25 * MIN);
});

test("rounds: three short breaks, then a long one, then the cycle restarts", () => {
  let t = fresh();
  const seen: string[] = [];
  for (let i = 0; i < 8; i++) {
    t = advance(t, { ...s, autoStartBreaks: false }, 0);
    seen.push(`${t.mode}${t.round}`);
  }
  assert.deepEqual(seen, ["short1", "focus2", "short2", "focus3", "short3", "focus4", "long4", "focus1"]);
});

test("advance auto-starts per setting and derives the next id", () => {
  const t = advance(start(fresh(), 0), s, 25 * MIN);
  assert.equal(t.status, "running"); // autoStartBreaks on by default
  assert.equal(t.endsAt, 30 * MIN);
  assert.equal(t.id, "x-2");
  const f = advance(t, s, 30 * MIN);
  assert.equal(f.status, "idle"); // autoStartFocus off by default
  assert.equal(f.id, "x-3");
  assert.equal(nextId("abc"), "abc-1");
});

test("skip moves on without completing anything", () => {
  const t = skip(start(fresh(), 0), s, 3 * MIN);
  assert.equal(t.mode, "short");
  assert.equal(t.focusedMs, 0);
});

test("restart returns to the session start; setMode picks a mode at full length", () => {
  let t = adjust(start(fresh(), 0), 1, MIN);
  t = restart(t, s, MIN);
  assert.equal(t.status, "idle");
  assert.equal(t.remaining, 25 * MIN);
  assert.equal(t.plannedMs, 25 * MIN);
  assert.equal(t.focusedMs, 0);
  t = setMode(t, s, "long", MIN);
  assert.equal(t.remaining, 15 * MIN);
  assert.equal(t.status, "idle");
});

test("applySettings resets an idle session only when its mode's minutes change", () => {
  const ns = { ...s, minutes: { ...s.minutes, focus: 50 } };
  assert.equal(applySettings(fresh(), s, ns).remaining, 50 * MIN);
  const adjusted = adjust(fresh(), 1, 0);
  assert.equal(applySettings(adjusted, s, { ...s }), adjusted); // ±5 survives other edits
  assert.equal(applySettings(adjusted, s, { ...s, minutes: { ...s.minutes, short: 9 } }), adjusted);
  const running = start(fresh(), 0);
  assert.equal(applySettings(running, s, ns), running);
});

// ---- ±5 ----

test("a late −5 in every mode, running and paused", () => {
  const cases: [number, number | null][] = [
    [6 * MIN, 1 * MIN],
    [3 * MIN, 1 * MIN],
    [61 * SEC, 1 * MIN],
    [50 * SEC, null], // disabled at a minute or less
  ];
  for (const mode of MODES) {
    for (const status of ["running", "paused"] as const) {
      for (const [left, after] of cases) {
        const t = withLeft(mode, left, status);
        const label = `${mode} ${status} ${left / SEC}s`;
        assert.equal(canAdjust(t, -1, 0), after !== null, label);
        const n = adjust(t, -1, 0);
        assert.equal(remainingAt(n, 0), after ?? left, label);
        assert.equal(n.status, status, `${label}: never ends the session`);
        assert.equal(n.plannedMs, t.plannedMs - (left - (after ?? left)), label);
      }
    }
  }
  assert.equal(remainingAt(adjust(withLeft("focus", 6 * MIN, "running"), -1, 0), 0), 1 * MIN);
});

test("+5 stops at each mode's ceiling", () => {
  for (const mode of MODES) {
    const limit = modeLimitMs(mode);
    const below = { ...fresh(mode), plannedMs: limit - 5 * MIN, remaining: limit - 5 * MIN };
    assert.equal(canAdjust(below, 1, 0), true, mode);
    const at = adjust(below, 1, 0);
    assert.equal(at.plannedMs, limit, mode);
    assert.equal(canAdjust(at, 1, 0), false, mode);
    assert.equal(adjust(at, 1, 0), at, mode);
    const nearly = { ...fresh(mode), plannedMs: limit - 4 * MIN, remaining: limit - 4 * MIN };
    assert.equal(canAdjust(nearly, 1, 0), false, `${mode}: would pass the limit`);
  }
});

test("±5 while idle adjusts the coming session, not the settings", () => {
  const t = adjust(fresh(), 1, 0);
  assert.equal(t.remaining, 30 * MIN);
  assert.equal(t.plannedMs, 30 * MIN);
  assert.equal(s.minutes.focus, 25);
  const d = adjust(adjust(fresh(), -1, 0), -1, 0);
  assert.equal(d.remaining, 15 * MIN);
  assert.equal(start(d, 0).endsAt, 15 * MIN);
});

test("±5 while running moves the end and keeps focusedMs exact", () => {
  let t = start(fresh(), 0);
  t = adjust(t, 1, 10 * MIN);
  assert.equal(t.endsAt, 30 * MIN);
  assert.equal(t.plannedMs, 30 * MIN);
  assert.equal(focusedAt(t, 12 * MIN), 12 * MIN);
  t = adjust(t, -1, 20 * MIN);
  assert.equal(t.endsAt, 25 * MIN);
  assert.equal(focusedAt(t, 25 * MIN), 25 * MIN);
  assert.equal(progressAt(t, 20 * MIN), 0.8);
});

test("every control leaves an expired session for completion", () => {
  const t = start(fresh(), 0);
  const after = 25 * MIN + 1;
  assert.equal(isExpired(t, after), true);
  assert.equal(pause(t, after), t);
  assert.equal(canAdjust(t, 1, after), false);
  assert.equal(canAdjust(t, -1, after), false);
  assert.equal(adjust(t, 1, after), t);
  assert.equal(skip(t, s, after), t);
  assert.equal(restart(t, s, after), t);
  assert.equal(setMode(t, s, "short", after), t);
  assert.equal(isExpired(t, 25 * MIN - 1), false);
  assert.equal(pause(t, 25 * MIN - 1).remaining, 1);
});
