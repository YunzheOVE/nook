import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_SETTINGS as s } from "../config.ts";
import { initialState, start, pause, tick, advance, remainingAt } from "./timer.ts";

const MIN = 60_000;

test("keeps time from the end timestamp, not from ticks", () => {
  let t = start(initialState(s, 0), 0);
  assert.equal(remainingAt(t, 10 * MIN), 15 * MIN); // no ticks happened in between
  t = pause(t, 10 * MIN);
  assert.equal(remainingAt(t, 99 * MIN), 15 * MIN); // paused time does not move
});

test("finishing focus lights a candle and moves to a short break", () => {
  const t = start(initialState(s, 0), 0);
  const { state, finished } = tick(t, s, 25 * MIN);
  assert.equal(finished, "focus");
  assert.equal(state.mode, "short");
  assert.equal(state.candles.count, 1);
  assert.equal(state.status, "running"); // autoStartBreaks is on by default
});

test("every 4th focus leads to a long break, then the cycle restarts", () => {
  let t = { ...initialState(s, 0), round: 4 };
  t = advance(t, s, 0, true);
  assert.equal(t.mode, "long");
  t = advance(t, s, 0, true);
  assert.equal(t.mode, "focus");
  assert.equal(t.round, 1);
});

test("skipping focus does not count a candle", () => {
  const t = advance(initialState(s, 0), s, 0, false);
  assert.equal(t.candles.count, 0);
});

test("a session that ended while the tab was closed starts its follow-up from now", () => {
  const t = start(initialState(s, 0), 0);
  const { state } = tick(t, s, 300 * MIN);
  assert.equal(state.endsAt, 300 * MIN + 5 * MIN);
});
