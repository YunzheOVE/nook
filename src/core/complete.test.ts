import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_SETTINGS, MIN, dayKey, emptyDays } from "./schema.ts";
import { FOLLOW_GRACE_MS, addRecord, catchUp, complete, control, prune } from "./complete.ts";
import { adjust, freshSession, pause, restart, setMode, skip, start } from "./timer.ts";

const s = DEFAULT_SETTINGS;
const T0 = new Date(2026, 11, 1, 9, 0).getTime();
const running = (at = T0) => start({ ...freshSession(s, "a-1"), intention: "Write intro" }, at);

test("a running session that ended while away completes at its end time", () => {
  const c = complete(running(), s, T0 + 300 * MIN, "cabin");
  assert.ok(c?.record);
  assert.equal(c.record.end, T0 + 25 * MIN); // not the time it was noticed
  assert.equal(c.record.start, T0);
  assert.equal(c.record.minutes, 25);
  assert.equal(c.record.intention, "Write intro");
  assert.equal(c.record.outcome, null);
  // noticed long after: the break doesn't run unattended; it waits, idle, at full length
  assert.equal(c.session.mode, "short");
  assert.equal(c.session.status, "idle");
  assert.equal(c.session.endsAt, null);
  assert.equal(c.session.remaining, 5 * MIN);
});

test("not yet ended, idle and paused sessions never complete", () => {
  assert.equal(complete(running(), s, T0 + 24 * MIN, "cabin"), null);
  assert.equal(complete(freshSession(s, "a-1"), s, T0 + 999 * MIN, "cabin"), null);
  const paused = pause(running(), T0 + MIN);
  assert.equal(complete(paused, s, T0 + 999 * MIN, "cabin"), null);
});

test("credit is the time actually focused", () => {
  let t = pause(running(), T0 + 10 * MIN);
  t = start(t, T0 + 40 * MIN); // 30 min pause
  const c = complete(t, s, t.endsAt!, "cabin")!;
  assert.equal(c.record!.minutes, 25);
  assert.equal(c.record!.end - c.record!.start, 55 * MIN);
});

test("a reload after completion writes nothing new", () => {
  const c = complete(running(), s, T0 + 25 * MIN, "cabin")!;
  let days = addRecord(emptyDays(), c.record!);
  // reload: the saved session is the follow-up, which hasn't ended
  assert.equal(complete(c.session, s, T0 + 26 * MIN, "cabin"), null);
  // and adding the same record again changes nothing
  assert.equal(addRecord(days, c.record!), days);
  days = addRecord(days, c.record!);
  assert.equal(days.byDay[dayKey(T0)].sessions, 1);
});

test("two tabs completing the same session reach identical state and one record", () => {
  const t = running();
  const a = complete(t, s, T0 + 25 * MIN + 200, "cabin")!;
  const b = complete(t, s, T0 + 25 * MIN + 900, "cabin")!;
  assert.deepEqual(a.session, b.session);
  assert.deepEqual(a.record, b.record);
  const days = addRecord(addRecord(emptyDays(), a.record!), b.record!);
  assert.equal(days.byDay[dayKey(T0)].records.length, 1);
  assert.equal(days.byDay[dayKey(T0)].minutes, 25);
});

test("delayed tabs: any two tabs on the same side of the grace write identical state", () => {
  const t = running();
  const end = T0 + 25 * MIN;
  const late = [FOLLOW_GRACE_MS + 1, 5 * MIN, 90 * MIN, 3 * 86_400_000].map((d) => complete(t, s, end + d, "cabin")!);
  for (const c of late) {
    assert.deepEqual(c.session, late[0].session);
    assert.deepEqual(c.record, late[0].record);
  }
  const onTime = [0, 1, 59_000, FOLLOW_GRACE_MS].map((d) => complete(t, s, end + d, "cabin")!);
  for (const c of onTime) assert.deepEqual(c.session, onTime[0].session);
  assert.equal(onTime[0].session.status, "running");
  assert.equal(onTime[0].session.endsAt, end + 5 * MIN); // shared start: the focus's own end
});

test("a late notice never runs or credits a focus nobody started", () => {
  const brk = start(freshSession(s, "a-2", "short"), T0);
  const c = catchUp(brk, { ...s, autoStartFocus: true }, T0 + 600 * MIN, "cabin");
  assert.equal(c.completions.length, 1);
  assert.equal(c.session.mode, "focus");
  assert.equal(c.session.status, "idle");
});

test("control: a pause that lands after the end completes first, then pauses the next session", () => {
  const t = running();
  const end = T0 + 25 * MIN;
  const r = control(t, s, end + 30_000, "cabin", (x) => pause(x, end + 30_000));
  assert.equal(r.completions.length, 1);
  assert.equal(r.completions[0].record!.minutes, 25);
  assert.equal(r.session.mode, "short");
  assert.equal(r.session.status, "paused");
  assert.equal(r.session.remaining, 4.5 * MIN);
  // without control, a pure pause leaves the expired session for completion instead of trapping it
  assert.equal(pause(t, end + 30_000), t);
});

test("control: +5 after the end can't revive the finished focus", () => {
  const t = running();
  const end = T0 + 25 * MIN;
  assert.equal(adjust(t, 1, end + 1000), t);
  const r = control(t, s, end + 1000, "cabin", (x) => adjust(x, 1, end + 1000));
  assert.equal(r.completions[0].record!.minutes, 25);
  assert.equal(r.session.mode, "short");
  assert.equal(r.session.plannedMs, 10 * MIN); // the +5 went to the break
});

test("control: skip, restart and a mode pick after the end still credit the focus", () => {
  const t = running();
  const at = T0 + 26 * MIN;
  for (const action of [(x: typeof t) => skip(x, s, at), (x: typeof t) => restart(x, s, at), (x: typeof t) => setMode(x, s, "long", at)]) {
    assert.equal(action(t), t); // pure controls leave it for completion
    const r = control(t, s, at, "cabin", action);
    assert.equal(r.completions.length, 1);
    assert.equal(r.completions[0].record!.minutes, 25);
  }
});

test("a session across midnight counts toward the day it started", () => {
  const late = new Date(2026, 11, 1, 23, 50).getTime();
  const c = complete(running(late), s, late + 25 * MIN, "cabin")!;
  const days = addRecord(emptyDays(), c.record!);
  assert.deepEqual(Object.keys(days.byDay), ["2026-12-01"]);
});

test("breaks complete with no record", () => {
  const brk = start(freshSession(s, "a-2", "short"), T0);
  const c = complete(brk, s, T0 + 5 * MIN, "cabin")!;
  assert.equal(c.record, null);
  assert.equal(c.session.mode, "focus");
  assert.equal(c.session.round, 2);
});

test("catchUp completes a chain of auto-started sessions", () => {
  const auto = { ...s, autoStartFocus: true };
  const t = running();
  // noticed exactly at the end: the break starts at the focus's end and runs on
  const r = catchUp(t, auto, T0 + 25 * MIN + 30_000, "cabin");
  assert.equal(r.completions.length, 1);
  assert.equal(r.session.mode, "short");
  assert.equal(r.session.endsAt, T0 + 30 * MIN);
});

test("prune keeps 60 days", () => {
  const byDay = { "2026-09-01": 1, "2026-10-03": 2, "2026-12-01": 3 };
  assert.deepEqual(Object.keys(prune(byDay, T0)), ["2026-10-03", "2026-12-01"]);
});
