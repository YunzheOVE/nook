import { test } from "node:test";
import assert from "node:assert/strict";
import { migrate } from "../core/migrate.ts";
import { KEYS } from "../core/schema.ts";
import { makeKV } from "./kv.ts";

function fakeStorage() {
  const m = new Map<string, string>();
  let full = false;
  return {
    m,
    fill: (v: boolean) => void (full = v),
    s: {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => {
        if (full) throw new DOMException("over quota", "QuotaExceededError");
        m.set(k, v);
      },
    },
  };
}

test("a write rejected over quota reads back the new value, not the stale stored one", () => {
  const f = fakeStorage();
  const { kv, isBlocked } = makeKV(() => f.s);
  kv.setItem("nook:session", "old");
  f.fill(true);
  kv.setItem("nook:session", "new");
  assert.equal(f.m.get("nook:session"), "old");
  assert.equal(kv.getItem("nook:session"), "new");
  assert.equal(isBlocked(), true);
  // once a write succeeds again, storage is the source again
  f.fill(false);
  kv.setItem("nook:session", "newer");
  f.m.set("nook:session", "from another tab");
  assert.equal(kv.getItem("nook:session"), "from another tab");
});

test("storage that throws on every call runs from memory", () => {
  const { kv } = makeKV(() => {
    throw new Error("SecurityError");
  });
  assert.equal(kv.getItem("a"), null);
  kv.setItem("a", "1");
  assert.equal(kv.getItem("a"), "1");
});

test("after an incomplete migration, edits stay in memory so the rerun can't overwrite them", () => {
  const f = fakeStorage();
  f.m.set("ws.task", JSON.stringify("old task"));
  // the first load: every nook:* key saves but the nook:meta write is rejected
  const first = migrate({ getItem: f.s.getItem, setItem: (k, v) => (k === KEYS.meta ? undefined : f.s.setItem(k, v)) }, 1);
  assert.equal(first.ok, false);
  const { kv, hold, isBlocked } = makeKV(() => f.s);
  hold();
  const before = f.m.get(KEYS.session);
  kv.setItem(KEYS.session, JSON.stringify({ intention: "new task" }));
  assert.equal(JSON.parse(kv.getItem(KEYS.session)!).intention, "new task", "this visit sees its edit");
  assert.equal(f.m.get(KEYS.session), before, "the edit never reached storage");
  assert.equal(isBlocked(), true, "the storage warning shows");
  // the reload: migration completes from ws.*, which nothing touched
  assert.deepEqual(migrate(f.s, 2), { ok: true, ran: true, from: "ws" });
  assert.equal(f.m.get("ws.task"), JSON.stringify("old task"));
  assert.equal(JSON.parse(f.m.get(KEYS.session)!).intention, "old task");
});
