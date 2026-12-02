import { test } from "node:test";
import assert from "node:assert/strict";
import type { RoomSound } from "../../audio/types.ts";
import type { Sounds } from "../../core/schema.ts";
import { activePreset, chipState, effective, isOn, linkState, shouldPlay } from "./sounds-mix.ts";

const levels = { rain: 0.45, fire: 0, cafe: 0, brown: 0, lofi: 0.3, wind: 0, train: 0, crickets: 0 };
const base: Sounds = { v: 2, master: 0.45, levels, off: [], pauseOnBreak: false, custom: 0.5, musicTrack: "cat-cafe", musicLink: "" };
const room: RoomSound = {
  channels: [
    { id: "rain", label: "Rain", outside: true },
    { id: "fire", label: "Fire", outside: false },
    { id: "lofi", label: "Music", outside: false },
  ],
  presets: [
    { id: "default", label: "Default", levels: { rain: 0.45, lofi: 0.3 } },
    { id: "fireside", label: "Fireside", levels: { fire: 0.6 } },
  ],
  breakMix: {},
  curve: () => ({}),
};

test("a switched-off channel is silent but keeps its level", () => {
  const s = { ...base, off: ["rain" as const] };
  assert.equal(effective(s, "rain"), 0);
  assert.equal(isOn(s, "rain"), false);
  assert.equal(s.levels.rain, 0.45);
  assert.equal(isOn(base, "rain"), true);
  assert.equal(isOn(base, "fire"), false);
});

test("the active preset matches the room's channels as heard, or none for your own mix", () => {
  assert.equal(activePreset(room, base)?.id, "default");
  // channels outside the room don't count
  assert.equal(activePreset(room, { ...base, levels: { ...levels, crickets: 0.9 } })?.id, "default");
  assert.equal(activePreset(room, { ...base, levels: { ...levels, rain: 0.5 } }), null);
  // switching rain and music off and the fire on gives the fireside preset
  assert.equal(activePreset(room, { ...base, off: ["rain", "lofi"], levels: { ...levels, fire: 0.6 } })?.id, "fireside");
});

test("the link field's state", () => {
  assert.equal(linkState("  ", false, false), "empty");
  assert.equal(linkState("hello", false, false), "invalid");
  assert.equal(linkState("https://youtu.be/abcdefg", true, false), "ok");
  assert.equal(linkState("https://youtu.be/abcdefg", true, true), "failed");
});

test("the sound chip: failed beats muted, and resume only shows when sound should play", () => {
  assert.equal(chipState("failed", true, true), "failed");
  assert.equal(chipState("playing", true, true), "muted");
  assert.equal(chipState("muted", false, false), "muted");
  assert.equal(chipState("locked", false, true), "locked");
  assert.equal(chipState("locked", false, false), "on");
  assert.equal(chipState("playing", false, true), "on");
});

test("sound plays in a running focus, in a break unless paused for breaks, and while tuning", () => {
  assert.equal(shouldPlay(true, false, true, false), true);
  assert.equal(shouldPlay(true, true, false, false), true);
  assert.equal(shouldPlay(true, true, true, false), false);
  assert.equal(shouldPlay(false, false, false, false), false);
  assert.equal(shouldPlay(false, false, false, true), true);
});
