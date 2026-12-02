// localStorage snapshots in the shape today's app (src/components/timer-app.tsx) writes them,
// and what the migration must turn each into. The expected values are written out by hand from
// PLAN §4.2, not computed by the migration's own code, so the checks are independent of it.
// Used by migrate.test.ts and scripts/m0-acceptance.mjs.
import { DEFAULT_NOTE, DEFAULT_SETTINGS, DEFAULT_SOUNDS, type Session, type Settings } from "./schema.ts";
import type { NookData } from "./migrate.ts";

const MIN = 60_000;
const j = (x: unknown) => JSON.stringify(x);

export const FIXTURE_NOW = new Date(2026, 11, 1, 10, 0).getTime();

const heavySettings = {
  minutes: { focus: 50, short: 10, long: 30 }, roundsBeforeLongBreak: 3, autoStartBreaks: true, autoStartFocus: true,
  autoFade: false, sky: "clock", chimeSound: "bowl", notifications: true, scene: "tokyo", calmMotion: true,
};
const focus25 = { ...heavySettings, minutes: { focus: 25, short: 5, long: 15 }, scene: "greenhouse" };

const heavyLog = {
  days: {
    "2026-11-28": { sessions: 4, minutes: 200 },
    "2026-11-30": { sessions: 6, minutes: 300 },
    "2026-12-01": { sessions: 1, minutes: 50 },
  },
  tasks: [
    { id: "1", text: "Read chapter 3", day: "2026-11-30", done: true },
    { id: "2", text: "Email Sam", day: "2026-11-30", done: false },
    { id: "3", text: "  Outline essay ", day: "2026-12-01", done: true },
    { id: "4", text: "Next week's plan", day: "2026-12-01", done: false },
  ],
};

export const FIXTURE_NAMES = ["fresh", "heavy", "running", "lowered", "loweredPaused", "paused", "expired", "corrupt"] as const;
export type FixtureName = (typeof FIXTURE_NAMES)[number];

/** The ws.* snapshots, with running timers placed relative to `now`. */
export function makeFixtures(now: number): Record<FixtureName, Record<string, string>> {
  return {
    fresh: {},
    heavy: {
      "ws.settings": j(heavySettings),
      "ws.sounds": j({
        master: 0.7, levels: { rain: 0.6, fire: 0.2, cafe: 0, lofi: 0.4 }, off: ["fire", "nope"], pauseOnBreak: true,
        custom: 0.3, musicTrack: "blue-hour-jazz", musicLink: "https://www.youtube.com/watch?v=jfKfPfyJRdk",
      }),
      "ws.timer": j({ mode: "focus", status: "idle", endsAt: null, remaining: 50 * MIN, round: 2, candles: { day: "2026-12-01", count: 1 } }),
      "ws.log": j(heavyLog),
      "ws.task": j("Finish the migration"),
      "ws.queue": j(["Email Sam", "Tidy notes", "", "Plan Friday"]),
      "ws.lamp": j(false),
    },
    running: {
      "ws.settings": j(focus25),
      "ws.timer": j({ mode: "focus", status: "running", endsAt: now + 10 * MIN, remaining: 25 * MIN, round: 1, candles: { day: "2026-12-01", count: 0 } }),
      "ws.task": j("Draft section 2"),
    },
    // a 50-minute focus still underway after the setting was lowered to 25
    lowered: {
      "ws.settings": j(focus25),
      "ws.timer": j({ mode: "focus", status: "running", endsAt: now + 40 * MIN, remaining: 50 * MIN, round: 1, candles: { day: "2026-12-01", count: 0 } }),
    },
    loweredPaused: {
      "ws.settings": j(focus25),
      "ws.timer": j({ mode: "focus", status: "paused", endsAt: null, remaining: 40 * MIN, round: 1, candles: { day: "2026-12-01", count: 0 } }),
    },
    paused: {
      "ws.timer": j({ mode: "short", status: "paused", endsAt: null, remaining: 2 * MIN, round: 3, candles: { day: "2026-12-01", count: 2 } }),
    },
    expired: {
      "ws.timer": j({ mode: "focus", status: "running", endsAt: now - 90 * MIN, remaining: 25 * MIN, round: 4, candles: { day: "2026-12-01", count: 3 } }),
      "ws.task": j("Old task"),
    },
    corrupt: {
      "ws.settings": "{not json",
      "ws.sounds": j({ master: "loud", levels: [1, 2], off: "rain", musicTrack: "gone" }),
      "ws.timer": j({ mode: "nap", status: "running", endsAt: "soon", remaining: -5, round: 99 }),
      "ws.log": j({ days: { "yesterday": { sessions: 1 }, "2026-11-30": { sessions: "two", minutes: 1e9 } }, tasks: "none" }),
      "ws.task": j(42),
      "ws.queue": j({ a: 1 }),
      "ws.lamp": j("on"),
    },
  };
}

export const FIXTURES = makeFixtures(FIXTURE_NOW);

// ---- expected nook:* (hand-written) ----

const settings25: Settings = {
  v: 2, minutes: { focus: 25, short: 5, long: 15 }, roundsBeforeLongBreak: 3, autoStartBreaks: true, autoStartFocus: true,
  fadeWhileFocusing: false, checkIn: true, breakSuggestions: true, deskWindowOnStart: false, chime: "bowl",
  notifications: true, calmMotion: true, room: "greenhouse",
};

const idleSession = (id: string, minutes: number): Session => ({
  v: 2, id, mode: "focus", status: "idle", endsAt: null, remaining: minutes * MIN, plannedMs: minutes * MIN,
  startedAt: null, focusedMs: 0, estimated: false, creditMs: null, round: 1, intention: "", checkIn: null,
});

const plain = (settings: Settings, session: Session): NookData => ({
  settings,
  sounds: { ...DEFAULT_SOUNDS, levels: { ...DEFAULT_SOUNDS.levels } },
  session,
  days: { v: 2, byDay: {} },
  queue: [],
  note: { ...DEFAULT_NOTE },
  objects: { v: 2, byRoom: {} },
});

/**
 * What nook:* must hold after migrating fixture `name`, seeded at `seedNow` and migrated at `at`
 * (nook:meta.migratedAt).
 */
export function expected(name: FixtureName, seedNow: number, at: number): NookData {
  const id = `s${at.toString(36)}m-1`;
  switch (name) {
    case "fresh":
      return plain({ ...DEFAULT_SETTINGS }, idleSession(id, 25));
    case "heavy":
      return {
        settings: {
          v: 2, minutes: { focus: 50, short: 10, long: 30 }, roundsBeforeLongBreak: 3, autoStartBreaks: true,
          autoStartFocus: true, fadeWhileFocusing: false, checkIn: true, breakSuggestions: true, deskWindowOnStart: false,
          chime: "bowl", notifications: true, calmMotion: true, room: "study",
        },
        sounds: {
          v: 2, master: 0.7,
          levels: { rain: 0.6, fire: 0.2, cafe: 0, brown: 0, lofi: 0.4, wind: 0, train: 0, crickets: 0 },
          off: ["fire"], pauseOnBreak: true, custom: 0.3, musicTrack: "blue-hour-jazz",
          musicLink: "https://www.youtube.com/watch?v=jfKfPfyJRdk",
        },
        session: { ...idleSession(id, 50), round: 2, intention: "Finish the migration" },
        days: {
          v: 2,
          byDay: {
            "2026-11-28": { minutes: 200, sessions: 4, records: [], done: [] },
            "2026-11-30": { minutes: 300, sessions: 6, records: [], done: ["Read chapter 3"] },
            "2026-12-01": { minutes: 50, sessions: 1, records: [], done: ["Outline essay"] },
          },
        },
        queue: ["Email Sam", "Tidy notes", "Plan Friday", "Next week's plan"],
        note: { v: 2, text: "", writtenOn: "", dismissed: true },
        objects: { v: 2, byRoom: { study: { lamp: false } } },
      };
    case "running": {
      const endsAt = seedNow + 10 * MIN;
      const rem = endsAt - at;
      return plain(settings25, {
        ...idleSession(id, 25), status: "running", endsAt, remaining: rem, plannedMs: 25 * MIN,
        startedAt: endsAt - 25 * MIN, focusedMs: 25 * MIN - rem, estimated: true, creditMs: 25 * MIN,
        intention: "Draft section 2",
      });
    }
    case "lowered": {
      // the countdown is kept (40 min left); the credit is the configured 25 minutes
      const endsAt = seedNow + 40 * MIN;
      const rem = endsAt - at;
      return plain(settings25, {
        ...idleSession(id, 25), status: "running", endsAt, remaining: rem, plannedMs: rem,
        startedAt: at, focusedMs: 0, estimated: true, creditMs: 25 * MIN,
      });
    }
    case "loweredPaused":
      return plain(settings25, {
        ...idleSession(id, 25), status: "paused", remaining: 40 * MIN, plannedMs: 40 * MIN,
        startedAt: at, focusedMs: 0, estimated: true, creditMs: 25 * MIN,
      });
    case "paused":
      return plain({ ...DEFAULT_SETTINGS }, {
        ...idleSession(id, 25), mode: "short", status: "paused", remaining: 2 * MIN, plannedMs: 5 * MIN,
        startedAt: at - 3 * MIN, focusedMs: 3 * MIN, estimated: true, creditMs: null, round: 3,
      });
    case "expired": {
      const endsAt = seedNow - 90 * MIN;
      return plain({ ...DEFAULT_SETTINGS }, {
        ...idleSession(id, 25), status: "running", endsAt, remaining: 0, plannedMs: 25 * MIN,
        startedAt: endsAt - 25 * MIN, focusedMs: 25 * MIN, estimated: true, creditMs: 25 * MIN, round: 4,
        intention: "Old task",
      });
    }
    case "corrupt":
      return {
        ...plain({ ...DEFAULT_SETTINGS }, {
          // running without a usable end: kept, but paused, at the full length
          ...idleSession(id, 25), status: "paused", startedAt: at, estimated: true, creditMs: 25 * MIN, round: 4,
        }),
        days: { v: 2, byDay: { "2026-11-30": { minutes: 1440, sessions: 0, records: [], done: [] } } },
      };
  }
}
