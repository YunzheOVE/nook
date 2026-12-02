import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_SETTINGS } from "./schema.ts";
import { isFreshStorage, normalizeSettings } from "./settings.ts";

test("settings fill in defaults and validate each field", () => {
  assert.deepEqual(normalizeSettings(null), DEFAULT_SETTINGS);
  assert.deepEqual(normalizeSettings({
    minutes: { focus: 900, short: -2, long: Number.NaN },
    roundsBeforeLongBreak: 0,
    autoStartBreaks: false,
    notifications: "true",
    chime: "missing",
    room: "tokyo",
  }), {
    ...DEFAULT_SETTINGS,
    minutes: { focus: 120, short: 1, long: 15 },
    roundsBeforeLongBreak: 2,
    autoStartBreaks: false,
    room: "study",
  });
  const rounded = normalizeSettings({ minutes: { long: 12.6 }, roundsBeforeLongBreak: 20 });
  assert.deepEqual(rounded.minutes, { ...DEFAULT_SETTINGS.minutes, long: 13 });
  assert.equal(rounded.roundsBeforeLongBreak, 8);
});

test("first run ignores unrelated keys and recognizes both versions of app data", () => {
  const fresh = (...keys: string[]) =>
    isFreshStorage({ length: keys.length, key: (index) => keys[index] ?? null });
  assert.equal(fresh(), true);
  assert.equal(fresh("nook-preferences", "ws-other"), true);
  assert.equal(fresh("other", "nook:meta"), false);
  assert.equal(fresh("other", "ws.settings"), false);
  assert.equal(fresh("nook:unknown"), false);
  assert.equal(fresh("ws.unknown"), false);
});
