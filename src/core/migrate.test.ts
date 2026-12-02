import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_SETTINGS, KEYS, MIN } from "./schema.ts";
import { migrate, type KV } from "./migrate.ts";
import { FIXTURES, FIXTURE_NAMES, FIXTURE_NOW as NOW, expected, makeFixtures, type FixtureName } from "./fixtures.ts";
import { complete } from "./complete.ts";
import { adjust, remainingAt, start } from "./timer.ts";

class Mem implements KV {
  data: Map<string, string>;
  writes = 0;
  failAt = -1; // throw on this write (0-based)
  blocked = false;
  dropMeta = false; // a meta write that silently doesn't stick
  constructor(init: Record<string, string> = {}) {
    this.data = new Map(Object.entries(init));
  }
  getItem(k: string) {
    if (this.blocked) throw new Error("SecurityError");
    return this.data.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    if (this.blocked) throw new Error("SecurityError");
    if (this.writes++ === this.failAt) throw new Error("QuotaExceededError");
    if (this.dropMeta && k === KEYS.meta) return;
    this.data.set(k, v);
  }
  json(k: string) {
    const raw = this.data.get(k);
    return raw === undefined ? undefined : JSON.parse(raw);
  }
  ws() {
    return Object.fromEntries([...this.data].filter(([k]) => k.startsWith("ws.")));
  }
  nook() {
    return Object.fromEntries([...this.data].filter(([k]) => k.startsWith("nook:")));
  }
}

const run = (name: FixtureName) => {
  const m = new Mem(FIXTURES[name]);
  const before = m.ws();
  const r = migrate(m, NOW);
  assert.deepEqual(m.ws(), before, `${name}: ws.* unchanged`);
  return { m, r };
};

test("every fixture migrates to exactly the hand-written expected nook:*", () => {
  for (const name of FIXTURE_NAMES) {
    const { m, r } = run(name);
    assert.deepEqual(r, { ok: true, ran: true, from: name === "fresh" ? "fresh" : "ws" }, name);
    assert.deepEqual(m.json(KEYS.meta), { v: 2, migratedAt: NOW, from: name === "fresh" ? "fresh" : "ws" }, name);
    const want = expected(name, NOW, NOW);
    for (const k of ["settings", "sounds", "session", "days", "queue", "note", "objects"] as const) {
      assert.deepEqual(m.json(KEYS[k]), want[k], `${name}: nook:${k}`);
    }
  }
});

test("expectations hold when the migration runs later than the seed", () => {
  for (const name of FIXTURE_NAMES) {
    const m = new Mem(makeFixtures(NOW)[name]);
    migrate(m, NOW + 3 * MIN);
    assert.deepEqual(m.json(KEYS.session), expected(name, NOW, NOW + 3 * MIN).session, name);
  }
});

test("running session: endsAt kept, start estimated, credited in full", () => {
  const { m } = run("running");
  const ses = m.json(KEYS.session);
  assert.equal(remainingAt(ses, NOW + 4 * MIN), 6 * MIN);
  const c = complete(ses, m.json(KEYS.settings), NOW + 10 * MIN, "greenhouse")!;
  assert.equal(c.record!.minutes, 25);
  assert.equal(c.record!.estimated, true);
  assert.equal(c.record!.start, NOW - 15 * MIN);
});

test("a 50-minute focus underway after the setting dropped to 25 keeps its countdown and credits 25", () => {
  const { m } = run("lowered");
  const ses = m.json(KEYS.session);
  assert.equal(remainingAt(ses, NOW), 40 * MIN); // the countdown the old app showed
  const c = complete(ses, m.json(KEYS.settings), NOW + 40 * MIN, "greenhouse")!;
  assert.equal(c.record!.minutes, 25); // as the old app would have credited
  const p = run("loweredPaused").m.json(KEYS.session);
  assert.equal(p.remaining, 40 * MIN);
  const done = complete(start(p, NOW), m.json(KEYS.settings), NOW + 40 * MIN, "greenhouse")!;
  assert.equal(done.record!.minutes, 25);
});

test("a hand-changed length drops the carried-over estimate", () => {
  const ses = run("lowered").m.json(KEYS.session);
  const longer = adjust(ses, 1, NOW);
  assert.equal(longer.creditMs, null);
  const c = complete(longer, DEFAULT_SETTINGS, longer.endsAt!, "cabin")!;
  assert.equal(c.record!.minutes, 45); // the time actually run
});

test("expired running session completes at its end on first load", () => {
  const { m } = run("expired");
  const c = complete(m.json(KEYS.session), m.json(KEYS.settings), NOW, "cabin")!;
  assert.equal(c.record!.end, NOW - 90 * MIN);
  assert.equal(c.record!.minutes, 25);
  assert.equal(c.record!.intention, "Old task");
  assert.equal(c.session.mode, "long"); // round 4 of 4
  assert.equal(c.session.status, "idle"); // noticed late: it waits for the person
});

test("storage-blocked browser: fails cleanly, writes nothing", () => {
  const m = new Mem(FIXTURES.heavy);
  m.blocked = true;
  const r = migrate(m, NOW);
  assert.equal(r.ok, false);
  m.blocked = false;
  assert.deepEqual(m.nook(), {});
});

test("a write that throws after each step, then a retry, matches a clean run", () => {
  const clean = run("heavy").m.nook();
  for (let step = 0; step < 8; step++) {
    const m = new Mem(FIXTURES.heavy);
    m.failAt = step;
    assert.equal(migrate(m, NOW).ok, false, `step ${step}`);
    assert.equal(m.data.has(KEYS.meta), false, `step ${step}: no meta`);
    m.failAt = -1;
    assert.deepEqual(migrate(m, NOW), { ok: true, ran: true, from: "ws" }, `step ${step}`);
    assert.deepEqual(m.nook(), clean, `step ${step}`);
    assert.deepEqual(m.ws(), new Mem(FIXTURES.heavy).ws());
  }
});

test("mixed keys without nook:meta are overwritten from ws.*", () => {
  const m = new Mem({ ...FIXTURES.heavy, [KEYS.settings]: JSON.stringify({ v: 2, junk: true }), [KEYS.queue]: "[\"stale\"]" });
  migrate(m, NOW);
  assert.equal(m.json(KEYS.settings).room, "study");
  assert.deepEqual(m.json(KEYS.queue), ["Email Sam", "Tidy notes", "Plan Friday", "Next week's plan"]);
});

test("a meta write that doesn't stick means the next load migrates again", () => {
  const m = new Mem(FIXTURES.heavy);
  m.dropMeta = true;
  assert.equal(migrate(m, NOW).ok, false);
  m.dropMeta = false;
  assert.deepEqual(migrate(m, NOW + 1000), { ok: true, ran: true, from: "ws" });
});

test("a second run after success changes nothing", () => {
  const { m } = run("heavy");
  const after = m.nook();
  const writes = m.writes;
  assert.deepEqual(migrate(m, NOW + 5 * MIN), { ok: true, ran: false });
  assert.equal(m.writes, writes);
  assert.deepEqual(m.nook(), after);
});

test("ws.* is byte-for-byte unchanged in every fixture", () => {
  for (const name of FIXTURE_NAMES) run(name); // run() asserts it
});
