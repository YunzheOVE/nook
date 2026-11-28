import { test } from "node:test";
import assert from "node:assert/strict";
import { EMPTY_LOG, finishTask, logSession, streak, toggleTask, week } from "./focus-log.ts";
import { DEFAULT_SETTINGS as s } from "../config.ts";
import { initialState, setMode } from "./timer.ts";

const DAY = 86_400_000;
const noon = new Date(2026, 10, 28, 12).getTime();

test("logs sessions and minutes per day", () => {
  let log = logSession(EMPTY_LOG, noon, 25);
  log = logSession(log, noon + 1000, 25);
  assert.deepEqual(log.days["2026-11-28"], { sessions: 2, minutes: 50 });
});

test("week lists 7 days oldest first, with empty days as zero", () => {
  const log = logSession(logSession(EMPTY_LOG, noon - 2 * DAY, 30), noon, 25);
  const w = week(log, noon);
  assert.equal(w.length, 7);
  assert.equal(w[6].minutes, 25);
  assert.equal(w[4].minutes, 30);
  assert.equal(w[5].sessions, 0);
});

test("streak counts days in a row, and today without a session doesn't break it", () => {
  let log = EMPTY_LOG;
  for (const d of [1, 2, 3]) log = logSession(log, noon - d * DAY, 25);
  assert.equal(streak(log, noon), 3);
  assert.equal(streak(logSession(log, noon, 25), noon), 4);
  assert.equal(streak(logSession(EMPTY_LOG, noon - 3 * DAY, 25), noon), 0);
});

test("finishing a task records it; blank tasks are ignored; tasks can be unticked", () => {
  let log = finishTask(EMPTY_LOG, noon, "  Review lecture notes ");
  log = finishTask(log, noon, "   ");
  assert.equal(log.tasks.length, 1);
  assert.equal(log.tasks[0].text, "Review lecture notes");
  log = toggleTask(log, log.tasks[0].id);
  assert.equal(log.tasks[0].done, false);
});

test("mode tabs jump to an idle session of that length", () => {
  const t = setMode({ ...initialState(s, 0), status: "running", endsAt: 5 }, s, "long");
  assert.equal(t.mode, "long");
  assert.equal(t.status, "idle");
  assert.equal(t.remaining, 15 * 60_000);
});
