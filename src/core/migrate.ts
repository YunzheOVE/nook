// One-time, resumable migration from today's `ws.*` keys to `nook:*` (PLAN §4.2).
// `ws.*` is only ever read. `nook:meta` is written last, so its presence means every other
// key is complete; without it the next load starts again from `ws.*`.
import { aliasRoom } from "./room-alias.ts";
import {
  CHIMES, DEFAULT_NOTE, DEFAULT_ROOM, DEFAULT_SETTINGS, DEFAULT_SOUNDS, KEYS, LIMITS, MAX_QUEUE, MODES,
  MUSIC_TRACK_IDS, SOUND_IDS, bool, emptyDay, emptyObjects, int, isObj, lengthOf, modeLimitMs, num, oneOf, str,
  type Day, type Days, type Meta, type Mode, type Note, type Objects, type Queue, type Session, type Settings, type Sounds,
} from "./schema.ts";
import { freshSession, newSessionId } from "./timer.ts";

/** The part of localStorage the migration uses. */
export type KV = { getItem(key: string): string | null; setItem(key: string, value: string): void };

export const WS_KEYS = ["ws.settings", "ws.sounds", "ws.timer", "ws.log", "ws.task", "ws.queue", "ws.lamp"] as const;
type WsKey = (typeof WS_KEYS)[number];

export type NookData = {
  settings: Settings; sounds: Sounds; session: Session; days: Days; queue: Queue; note: Note; objects: Objects;
};

export type MigrateResult =
  | { ok: true; ran: false } // already migrated
  | { ok: true; ran: true; from: Meta["from"] }
  | { ok: false; error: string }; // storage blocked or a write didn't stick: run on defaults this visit

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_TEXT = 500;
const text = (x: unknown) => (typeof x === "string" ? x.trim().slice(0, MAX_TEXT) : "");

export function migrateSettings(ws: unknown): Settings {
  if (!isObj(ws)) return { ...DEFAULT_SETTINGS };
  const d = DEFAULT_SETTINGS;
  const m = isObj(ws.minutes) ? ws.minutes : {};
  const minutes = Object.fromEntries(
    MODES.map((k) => [k, int(m[k], LIMITS[k][0], LIMITS[k][1], d.minutes[k])]),
  ) as Record<Mode, number>;
  return {
    v: 2,
    minutes,
    roundsBeforeLongBreak: int(ws.roundsBeforeLongBreak, LIMITS.rounds[0], LIMITS.rounds[1], d.roundsBeforeLongBreak),
    autoStartBreaks: bool(ws.autoStartBreaks, d.autoStartBreaks),
    autoStartFocus: bool(ws.autoStartFocus, d.autoStartFocus),
    fadeWhileFocusing: bool(ws.autoFade, d.fadeWhileFocusing),
    checkIn: d.checkIn,
    breakSuggestions: d.breakSuggestions,
    deskWindowOnStart: d.deskWindowOnStart,
    chime: oneOf(ws.chimeSound, CHIMES, d.chime),
    notifications: bool(ws.notifications, d.notifications),
    calmMotion: bool(ws.calmMotion, d.calmMotion),
    room: aliasRoom(ws.scene) ?? DEFAULT_ROOM,
  };
}

export function migrateSounds(ws: unknown): Sounds {
  if (!isObj(ws)) return { ...DEFAULT_SOUNDS, levels: { ...DEFAULT_SOUNDS.levels }, off: [] };
  const d = DEFAULT_SOUNDS;
  // an invalid levels field falls back to the default mix; inside a valid one, missing ids are 0
  const lv = ws.levels;
  const levels = isObj(lv)
    ? (Object.fromEntries(SOUND_IDS.map((id) => [id, num(lv[id], 0, 1, 0)])) as Sounds["levels"])
    : { ...d.levels };
  const off = Array.isArray(ws.off) ? SOUND_IDS.filter((id) => (ws.off as unknown[]).includes(id)) : [];
  return {
    v: 2,
    master: num(ws.master, 0, 1, d.master),
    levels,
    off,
    pauseOnBreak: bool(ws.pauseOnBreak, d.pauseOnBreak),
    custom: num(ws.custom, 0, 1, d.custom),
    musicTrack: oneOf(ws.musicTrack, MUSIC_TRACK_IDS, d.musicTrack),
    musicLink: str(ws.musicLink, d.musicLink).slice(0, 2000),
  };
}

/**
 * The old timer saved no start time and no pauses. A carried-over session keeps its countdown,
 * is credited the way the old app would have (the configured focus length, in `creditMs`) and
 * is marked `estimated`.
 */
export function migrateSession(ws: unknown, settings: Settings, intention: string, now: number): Session {
  const id = newSessionId(now, "m");
  const base = { ...freshSession(settings, id), intention };
  if (!isObj(ws)) return base;
  const mode = oneOf(ws.mode, MODES, "focus");
  const status = oneOf(ws.status, ["idle", "running", "paused"] as const, "idle");
  const round = int(ws.round, 1, settings.roundsBeforeLongBreak, 1);
  const len = lengthOf(mode, settings);
  const limit = modeLimitMs(mode);
  const s = { ...freshSession(settings, id, mode, round), intention };

  // The saved countdown is kept as it was, even if the setting changed since it started.
  // Credit is tracked apart from it: the old app credited the configured focus length.
  const creditMs = mode === "focus" ? len : null;
  if (status === "running" && typeof ws.endsAt === "number" && Number.isFinite(ws.endsAt)) {
    // an end further away than the mode allows can only be corrupt: cap it at the limit
    const endsAt = Math.min(ws.endsAt, now + limit);
    const rem = Math.max(0, endsAt - now);
    const plannedMs = Math.max(len, rem);
    // the running stretch opens at the moment of migration (or at the end, if already over)
    return {
      ...s, status: "running", endsAt, remaining: rem, plannedMs,
      startedAt: endsAt - plannedMs, focusedMs: plannedMs - rem, estimated: true, creditMs,
    };
  }
  const r = ws.remaining;
  const rem = typeof r === "number" && Number.isFinite(r) && r > 0 && r <= limit ? r : len;
  if (status === "running" || status === "paused") {
    const plannedMs = Math.max(len, rem);
    const focusedMs = plannedMs - rem;
    return { ...s, status: "paused", remaining: rem, plannedMs, startedAt: now - focusedMs, focusedMs, estimated: true, creditMs };
  }
  return s; // idle: a fresh session at the set length
}

export function migrateLog(ws: unknown): { days: Days; notDone: string[] } {
  const byDay: Record<string, Day> = {};
  const notDone: string[] = [];
  if (!isObj(ws)) return { days: { v: 2, byDay }, notDone };
  if (isObj(ws.days)) {
    for (const [k, v] of Object.entries(ws.days)) {
      if (!DAY_RE.test(k) || !isObj(v)) continue;
      byDay[k] = { ...emptyDay(), minutes: int(v.minutes, 0, 24 * 60, 0), sessions: int(v.sessions, 0, 500, 0) };
    }
  }
  if (Array.isArray(ws.tasks)) {
    for (const t of ws.tasks) {
      if (!isObj(t)) continue;
      const name = text(t.text);
      if (!name) continue;
      if (t.done === false) notDone.push(name);
      else if (typeof t.day === "string" && DAY_RE.test(t.day)) {
        const day = (byDay[t.day] ??= emptyDay());
        day.done.push(name);
      }
    }
  }
  return { days: { v: 2, byDay }, notDone };
}

export function migrateQueue(ws: unknown, extra: string[]): Queue {
  const list = [...(Array.isArray(ws) ? ws.map(text) : []), ...extra].filter(Boolean);
  return [...new Set(list)].slice(0, MAX_QUEUE);
}

export function migrateObjects(lamp: unknown, room: Settings["room"]): Objects {
  const o = emptyObjects();
  if (typeof lamp === "boolean") o.byRoom[room] = { lamp };
  return o;
}

/** Everything `nook:*` should hold, from whatever `ws.*` values were readable. Pure. */
export function buildFromWs(ws: Partial<Record<WsKey, unknown>>, now: number): NookData {
  const settings = migrateSettings(ws["ws.settings"]);
  const intention = text(ws["ws.task"]);
  const { days, notDone } = migrateLog(ws["ws.log"]);
  return {
    settings,
    sounds: migrateSounds(ws["ws.sounds"]),
    session: migrateSession(ws["ws.timer"], settings, intention, now),
    days,
    queue: migrateQueue(ws["ws.queue"], notDone),
    note: { ...DEFAULT_NOTE },
    objects: migrateObjects(ws["ws.lamp"], settings.room),
  };
}

const KEY_OF: Record<keyof NookData, string> = {
  settings: KEYS.settings, sounds: KEYS.sounds, session: KEYS.session, days: KEYS.days,
  queue: KEYS.queue, note: KEYS.note, objects: KEYS.objects,
};

function isDone(raw: string | null) {
  if (raw === null) return false;
  try {
    const m = JSON.parse(raw);
    return isObj(m) && m.v === 2;
  } catch {
    return false;
  }
}

/** Runs the migration against a store. Safe to call on every load. */
export function migrate(store: KV, now: number): MigrateResult {
  try {
    if (isDone(store.getItem(KEYS.meta))) return { ok: true, ran: false };
    const ws: Partial<Record<WsKey, unknown>> = {};
    let found = false;
    for (const k of WS_KEYS) {
      try {
        const raw = store.getItem(k);
        if (raw === null) continue;
        found = true;
        ws[k] = JSON.parse(raw);
      } catch {
        // a bad key falls back to its defaults and never blocks the rest
      }
    }
    const data = buildFromWs(ws, now);
    // overwrite any nook:* found: without nook:meta they can only be from an interrupted run
    for (const [name, key] of Object.entries(KEY_OF) as [keyof NookData, string][]) {
      const json = JSON.stringify(data[name]);
      store.setItem(key, json);
      if (store.getItem(key) !== json) return { ok: false, error: `${key} did not save` };
    }
    const from: Meta["from"] = found ? "ws" : "fresh";
    const meta = JSON.stringify({ v: 2, migratedAt: now, from } satisfies Meta);
    store.setItem(KEYS.meta, meta);
    if (store.getItem(KEYS.meta) !== meta) return { ok: false, error: `${KEYS.meta} did not save` };
    return { ok: true, ran: true, from };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

