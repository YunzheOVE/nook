import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_SETTINGS, KEYS, MIN, dayKey } from "./schema.ts";
import { FOLLOW_GRACE_MS } from "./complete.ts";
import { freshSession, pause, start } from "./timer.ts";
import { settle } from "./settle.ts";
import type { KV } from "./migrate.ts";

const s = DEFAULT_SETTINGS;
const T0 = new Date(2026, 11, 1, 9, 0).getTime();
const END = T0 + 25 * MIN;

class Shared implements KV {
  m = new Map<string, string>();
  blocked = false;
  getItem(k: string) {
    if (this.blocked) throw new Error("blocked");
    return this.m.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    if (this.blocked) throw new Error("blocked");
    this.m.set(k, v);
  }
}

function setup() {
  const kv = new Shared();
  const t = start({ ...freshSession(s, "a-1"), intention: "Essay" }, T0);
  kv.setItem(KEYS.session, JSON.stringify(t));
  return { kv, t };
}

test("two tabs either side of the grace boundary end with one state and one record", () => {
  for (const [a, b] of [[FOLLOW_GRACE_MS, FOLLOW_GRACE_MS + 1], [FOLLOW_GRACE_MS + 1, FOLLOW_GRACE_MS]]) {
    const { kv, t } = setup();
    const first = settle(kv, t, s, END + a, "cabin"); // tab A writes first
    const second = settle(kv, t, s, END + b, "cabin"); // tab B still holds the expired copy
    assert.deepEqual(second.session, first.session, `${a} then ${b}`);
    assert.equal(second.completions.length, 0, "B adopts what A stored");
    const days = JSON.parse(kv.getItem(KEYS.days)!);
    assert.equal(days.byDay[dayKey(T0)].sessions, 1);
    assert.deepEqual(JSON.parse(kv.getItem(KEYS.session)!), first.session);
  }
});

test("the first write decides: on time → running break, late → idle break", () => {
  const onTime = settle(setup().kv, setup().t, s, END + FOLLOW_GRACE_MS, "cabin");
  assert.equal(onTime.session.status, "running");
  const late = settle(setup().kv, setup().t, s, END + FOLLOW_GRACE_MS + 1, "cabin");
  assert.equal(late.session.status, "idle");
});

test("a control from a stale tab acts on the stored follow-up, not its own copy", () => {
  const { kv, t } = setup();
  settle(kv, t, s, END + 1000, "cabin");
  const r = settle(kv, t, s, END + 2000, "cabin", (x) => pause(x, END + 2000));
  assert.equal(r.session.mode, "short");
  assert.equal(r.session.status, "paused");
  assert.equal(JSON.parse(kv.getItem(KEYS.days)!).byDay[dayKey(T0)].sessions, 1);
});

test("nothing ended: the stored session is returned and nothing is written", () => {
  const { kv, t } = setup();
  const before = kv.getItem(KEYS.session);
  const r = settle(kv, t, s, T0 + MIN, "cabin");
  assert.deepEqual(r.session, t);
  assert.equal(kv.getItem(KEYS.session), before);
  assert.equal(kv.getItem(KEYS.days), null);
});

test("storage blocked: the tab completes its own copy", () => {
  const { kv, t } = setup();
  kv.blocked = true;
  const r = settle(kv, t, s, END + 1000, "cabin");
  assert.equal(r.completions.length, 1);
  assert.equal(r.session.mode, "short");
});
