import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_SETTINGS, DEFAULT_SOUNDS, MIN, SOUND_IDS, type Sounds } from "../core/schema.ts";
import { freshSession, start } from "../core/timer.ts";
import { fallbackStory, soundGains } from "./curves.ts";
import { LAYER_PEAK_CEILING, masterGain } from "./mix.ts";
import { cabinSound } from "./rooms/cabin.ts";
import { greenhouseSound } from "./rooms/greenhouse.ts";
import { studySound } from "./rooms/study.ts";
import { story as cabinStory } from "../rooms/cabin/story.ts";

const session = start(freshSession(DEFAULT_SETTINGS, "test"), 0);
const base = { room: studySound, session, now: 0, sounds: DEFAULT_SOUNDS, objects: {}, story: fallbackStory, hasFile: false, preview: false };
const closeTo = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-9);

test("rain follows the story frame, the window adds 6 dB, and the last minute settles", () => {
  const initial = soundGains(base).gains.rain!;
  const mid = soundGains({ ...base, now: session.plannedMs / 2 }).gains.rain!;
  closeTo(mid / initial, .7);
  closeTo(soundGains({ ...base, objects: { window: true } }).gains.rain! / initial, 10 ** .3);
  const story = () => ({ rain: .4 });
  const before = soundGains({ ...base, story, now: session.plannedMs - MIN }).gains.rain!;
  const last = soundGains({ ...base, story, now: session.plannedMs }).gains.rain!;
  closeTo(last / before, .7);
});

test("breaks use their own mix, brighten approaching the end, and can be silenced", () => {
  const breakSession = { ...session, mode: "short" as const };
  const first = soundGains({ ...base, session: breakSession, room: greenhouseSound });
  const last = soundGains({ ...base, session: breakSession, room: greenhouseSound, now: session.plannedMs });
  assert.equal(first.gains.rain, 0);
  assert.ok(first.gains.wind! > 0);
  closeTo(first.gains.wind! / last.gains.wind!, .85);
  assert.equal(soundGains({ ...base, session: breakSession, sounds: { ...DEFAULT_SOUNDS, pauseOnBreak: true } }).audible, false);
  assert.equal(soundGains({ ...base, session: { ...session, status: "paused" } }).audible, false);
  assert.equal(soundGains({ ...base, session: { ...session, status: "idle" }, preview: true }).audible, true);
});

test("a stove left to burn down still crackles, stoking raises it, and the user switch mutes", () => {
  const fireside = cabinSound.presets.find((p) => p.id === "fireside")!;
  const sounds = { ...DEFAULT_SOUNDS, levels: { ...DEFAULT_SOUNDS.levels, ...fireside.levels } };
  const input = { ...base, room: cabinSound, story: cabinStory, sounds, now: session.plannedMs * 0.8 };
  const burning = soundGains({ ...input, objects: { stove: false } }).gains.fire!;
  const stoked = soundGains({ ...input, objects: { stove: true } }).gains.fire!;
  assert.ok(burning > 0, "Fireside has fire without a touch");
  assert.ok(stoked > burning * 1.5, "stoking brings the fire up");
  assert.equal(soundGains({ ...input, sounds: { ...sounds, off: ["fire"] } }).gains.fire, 0);
});

test("the default cabin mix retains the calibrated pre-limiter gains", () => {
  const { gains } = soundGains({ ...base, room: cabinSound });
  const master = masterGain(DEFAULT_SOUNDS.master);
  assert.equal((master * gains.rain!).toFixed(4), "0.1442");
  assert.equal((master * gains.lofi!).toFixed(4), "0.0923");
});

test("full sliders, the open window and an own file remain within the master budget", () => {
  const levels = Object.fromEntries(SOUND_IDS.map((id) => [id, 1])) as Sounds["levels"];
  const sounds = { ...DEFAULT_SOUNDS, master: 1, levels, custom: 1 };
  const master = masterGain(sounds.master);
  for (const room of [cabinSound, greenhouseSound, studySound]) {
    for (const mode of ["focus", "short", "long"] as const) {
      for (let i = 0; i <= 100; i++) {
        const now = session.plannedMs * i / 100;
        const mix = soundGains({ ...base, room, now, session: { ...session, mode }, sounds, objects: { window: true, stove: true }, hasFile: true });
        const summedPeak = Object.values(mix.gains).reduce((sum, gain) => sum + gain * LAYER_PEAK_CEILING, 0);
        assert.ok(summedPeak * master <= master + 1e-9);
      }
    }
  }
});
