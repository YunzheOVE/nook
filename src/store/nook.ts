// The client stores for the rebuild (PLAN §1 "State"): one store per nook:* key on
// useSyncExternalStore, kept in step across tabs by the `storage` event. Session changes go
// through settle(), which completes against what is stored, so the first tab's write wins.
"use client";
import { useSyncExternalStore } from "react";
import type { Completion } from "@/core/complete";
import { migrate, type MigrateResult } from "@/core/migrate";
import { makeKV } from "./kv";
import { pickRoom } from "@/core/room-alias";
import { addToLine, closeCheckIn, finishIntention, finishRecorded, moveTask, pickTask, recordIntention, removeTask, setOutcome } from "@/core/ritual";
import { DEFAULT_SETTINGS, KEYS, emptyDays, isObj, type Days, type Outcome, type Queue, type Session, type Settings } from "@/core/schema";
import { isDays, isSession, settle } from "@/core/settle";
import { freshSession, newSessionId } from "@/core/timer";

import { BUILT_ROOMS } from "@/rooms/index";
export { BUILT_ROOMS };

// ---- storage, with a memory copy for browsers that block it ----

const store = makeKV(() => window.localStorage);
export const kv = store.kv;

// ---- boot: migrate once per page load, before any store is read ----

let migration: MigrateResult | null = null;
const all = new Set<() => void>();

function boot() {
  if (migration) return;
  try {
    migration = migrate(window.localStorage, Date.now());
  } catch (e) {
    migration = { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
  // an incomplete migration reruns on the next load, so nothing of this visit may reach storage
  if (!migration.ok) store.hold();
  window.addEventListener("storage", (e) => {
    if (e.key === null || e.key.startsWith("nook:")) all.forEach((n) => n());
  });
}

export const isStorageBlocked = store.isBlocked;

// ---- one store per key ----

/** A store for one nook:* key. Feature stores (store/sounds.ts, note.ts…) are built with it. */
export function keyStore<T>(key: string, parse: (x: unknown) => T | null, fallback: () => T) {
  let raw: string | null | undefined;
  let value: T | undefined;
  let fb: T | undefined;
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((l) => l());
  all.add(notify);
  const get = (): T => {
    boot();
    const r = kv.getItem(key);
    if (r !== raw || value === undefined) {
      raw = r;
      let parsed: T | null = null;
      try {
        parsed = r === null ? null : parse(JSON.parse(r));
      } catch {
        parsed = null;
      }
      value = parsed ?? (fb ??= fallback());
    }
    return value;
  };
  return {
    get,
    set(next: T) {
      boot();
      kv.setItem(key, JSON.stringify(next));
      notify();
    },
    notify,
    subscribe(l: () => void) {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}

const withDefaults = (x: unknown): Settings | null =>
  isObj(x) && x.v === 2
    ? { ...DEFAULT_SETTINGS, ...(x as Partial<Settings>), minutes: { ...DEFAULT_SETTINGS.minutes, ...(isObj(x.minutes) ? x.minutes : {}) } }
    : null;

export const settingsStore = keyStore<Settings>(KEYS.settings, withDefaults, () => ({ ...DEFAULT_SETTINGS }));
export const sessionStore = keyStore<Session>(
  KEYS.session,
  (x) => (isSession(x) ? x : null),
  () => freshSession(settingsStore.get(), newSessionId(Date.now())),
);
export const daysStore = keyStore<Days>(KEYS.days, (x) => (isDays(x) ? x : null), emptyDays);

const noSub = () => () => {};
export const useStore = <T,>(s: { get: () => T; subscribe: (l: () => void) => () => void }) =>
  useSyncExternalStore(s.subscribe, s.get, () => null);

/** null during server render and hydration. */
export const useSession = () => useStore(sessionStore);
export const useSettings = () => useStore(settingsStore);
export const useDays = () => useStore(daysStore);
export const useHydrated = () => useSyncExternalStore(noSub, () => true, () => false);

// ---- the clock's own 4 Hz tick: only the clock text subscribes ----

let now = 0;
const tickers = new Set<() => void>();
let tickId: number | undefined;
export const nowStore = {
  get: () => (now ||= Date.now()),
  /** Moves the clock's notion of now forward at once (after a click), so it never lags a state change. */
  bump(t = Date.now()) {
    now = t;
    tickers.forEach((l) => l());
  },
  subscribe(l: () => void) {
    tickers.add(l);
    if (tickers.size === 1) {
      now = Date.now();
      tickId = window.setInterval(() => nowStore.bump(), 250);
    }
    return () => {
      tickers.delete(l);
      if (!tickers.size) window.clearInterval(tickId);
    };
  },
};
export const useNow = () => useSyncExternalStore(nowStore.subscribe, nowStore.get, () => 0);

// ---- actions ----

const completed = new Set<(c: Completion) => void>();
/** Runs for each session this tab completes (another tab's completions arrive as plain state). */
export function onComplete(cb: (c: Completion) => void) {
  completed.add(cb);
  return () => {
    completed.delete(cb);
  };
}

export const currentRoom = () => pickRoom(settingsStore.get().room, BUILT_ROOMS);

/**
 * Applies a timer action to the stored session, completing first whatever has ended.
 * With no action it only completes (the tick and page load use that).
 */
export function act(action?: (t: Session, at: number) => Session): Completion[] {
  const at = Date.now();
  const r = settle(kv, sessionStore.get(), settingsStore.get(), at, currentRoom(), action ? (t) => action(t, at) : undefined);
  nowStore.bump(at);
  sessionStore.notify();
  if (r.days) daysStore.notify();
  for (const c of r.completions) completed.forEach((cb) => cb(c));
  return r.completions;
}

// ---- the ritual (M2): intention, queue, check-in answers ----

const isQueue = (x: unknown): x is Queue => Array.isArray(x) && x.every((t) => typeof t === "string");
export const queueStore = keyStore<Queue>(KEYS.queue, (x) => (isQueue(x) ? x : null), () => []);
export const useQueue = () => useStore(queueStore);

/** Types into the intention line, at any time: idle, running, paused or on a break. */
export const setIntention = (text: string) => act((t) => ({ ...t, intention: text.slice(0, 200) }));

/** Done: the intention moves to today's finished tasks and the first queued task moves up. */
export function finishTask() {
  const t = sessionStore.get();
  const days = daysStore.get();
  const r = finishIntention({ intention: t.intention, queue: queueStore.get() }, days, Date.now());
  if (r.days === days) return; // nothing written on the line
  daysStore.set(r.days);
  queueStore.set(r.line.queue);
  act((x) => ({ ...x, intention: r.line.intention }));
}

/** The task the check-in asks about: the one the finished focus was recorded with. */
export function checkInTask(t: Session, days: Days): string {
  return t.checkIn ? (recordIntention(days, t.checkIn.recordId) ?? t.intention) : t.intention;
}

/**
 * Answers the check-in. Done also finishes the focus's own task (not one typed into the line
 * since); any answer closes the card.
 */
export function answerCheckIn(outcome: Exclude<Outcome, null>, note = "") {
  const t = sessionStore.get();
  if (!t.checkIn) return;
  const days = setOutcome(daysStore.get(), t.checkIn.recordId, outcome, note);
  const task = checkInTask(t, days);
  daysStore.set(days);
  act((x) => closeCheckIn(x));
  if (outcome !== "done") return;
  const cur = sessionStore.get();
  const r = finishRecorded({ intention: cur.intention, queue: queueStore.get() }, task, days, Date.now());
  if (r.days === days) return;
  daysStore.set(r.days);
  if (r.line.queue !== queueStore.get()) queueStore.set(r.line.queue);
  if (r.line.intention !== cur.intention) act((x) => ({ ...x, intention: r.line.intention }));
}

export const dismissCheckIn = () => act((x) => closeCheckIn(x));

export function pickQueued(i: number) {
  const t = sessionStore.get();
  const r = pickTask({ intention: t.intention, queue: queueStore.get() }, i);
  queueStore.set(r.queue);
  act((x) => ({ ...x, intention: r.intention }));
}
/** Adds a task: the first one becomes this focus (the bar shows it at once), later ones queue up. */
export function addQueued(text: string) {
  const t = sessionStore.get();
  const r = addToLine({ intention: t.intention, queue: queueStore.get() }, text);
  if (r.queue !== queueStore.get()) queueStore.set(r.queue);
  if (r.intention !== t.intention) act((x) => ({ ...x, intention: r.intention }));
}
export const removeQueued = (i: number) => queueStore.set(removeTask(queueStore.get(), i));
export const moveQueued = (i: number, dir: 1 | -1) => queueStore.set(moveTask(queueStore.get(), i, dir));
