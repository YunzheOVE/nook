// The session timer (PLAN §3, §4.1). Pure: every function takes the time as `now`.
// Time is an end timestamp while running, never a ticking counter, so background tabs,
// sleep and reloads keep the clock right.
import { MIN, lengthOf, modeLimitMs, type Mode, type Session, type Settings } from "./schema.ts";

type TimerSettings = Pick<Settings, "minutes" | "roundsBeforeLongBreak" | "autoStartBreaks" | "autoStartFocus"> &
  Partial<Pick<Settings, "checkIn">>;

/** The check-in after a focus stays up this long, or until the break ends (PLAN §2.1). */
export const CHECK_IN_MS = 60_000;

export const ADJUST_MS = 5 * MIN;

/** A new id for a session chain. Later sessions get theirs from `nextId`, so two tabs agree. */
export const newSessionId = (now: number, salt = "") => `s${now.toString(36)}${salt}-1`;

export function nextId(id: string): string {
  const i = id.lastIndexOf("-");
  const n = Number(id.slice(i + 1));
  return i > 0 && Number.isInteger(n) ? `${id.slice(0, i)}-${n + 1}` : `${id}-1`;
}

export function freshSession(s: TimerSettings, id: string, mode: Mode = "focus", round = 1, intention = ""): Session {
  const plannedMs = lengthOf(mode, s);
  return {
    v: 2, id, mode, status: "idle", endsAt: null, remaining: plannedMs, plannedMs,
    startedAt: null, focusedMs: 0, estimated: false, creditMs: null, round, intention, checkIn: null,
  };
}

export const remainingAt = (t: Session, now: number) =>
  t.status === "running" && t.endsAt !== null ? Math.max(0, t.endsAt - now) : t.remaining;

/** Time actually run so far, pauses excluded. */
export function focusedAt(t: Session, now: number) {
  if (t.status !== "running" || t.endsAt === null) return t.focusedMs;
  const stretchStart = t.endsAt - t.remaining;
  return t.focusedMs + Math.max(0, Math.min(now, t.endsAt) - stretchStart);
}

/** How far through the session, 0..1. Drives the room's story. */
export const progressAt = (t: Session, now: number) =>
  t.plannedMs > 0 ? Math.min(1, Math.max(0, 1 - remainingAt(t, now) / t.plannedMs)) : 0;

/**
 * A running session whose end has passed. It must go through `complete()` first: every
 * control below leaves it unchanged, so a late pause or +5 can't trap it at zero or revive it.
 * Callers use `control()` in complete.ts, which completes first and then applies the action.
 */
export const isExpired = (t: Session, now: number) => t.status === "running" && t.endsAt !== null && now >= t.endsAt;

export function start(t: Session, now: number): Session {
  if (t.status === "running") return t;
  // a check-in is never carried into the next focus
  const checkIn = t.mode === "focus" ? null : t.checkIn;
  return { ...t, status: "running", endsAt: now + t.remaining, startedAt: t.startedAt ?? now, checkIn };
}

export function pause(t: Session, now: number): Session {
  if (t.status !== "running" || isExpired(t, now)) return t;
  return { ...t, status: "paused", endsAt: null, remaining: remainingAt(t, now), focusedMs: focusedAt(t, now) };
}

/** Back to the start of this session at its set length. */
export function restart(t: Session, s: TimerSettings, now: number): Session {
  if (isExpired(t, now)) return t;
  return { ...freshSession(s, t.id, t.mode, t.round, t.intention), checkIn: t.checkIn };
}

/** Pick a mode from the mode menu: it starts idle at that mode's full length. */
export function setMode(t: Session, s: TimerSettings, mode: Mode, now: number): Session {
  if (isExpired(t, now)) return t;
  return { ...freshSession(s, nextId(t.id), mode, t.round, t.intention), checkIn: mode === "focus" ? null : t.checkIn };
}

/**
 * Apply a changed length for this mode to an idle session so Settings show at once.
 * Only a real change of this mode's minutes resets it, so an idle ±5 survives other edits.
 */
export function applySettings(t: Session, prev: Pick<Settings, "minutes">, next: Pick<Settings, "minutes">): Session {
  if (t.status !== "idle" || prev.minutes[t.mode] === next.minutes[t.mode]) return t;
  const ms = lengthOf(t.mode, next);
  return { ...t, remaining: ms, plannedMs: ms };
}

// ---- ±5 (PLAN §3) ----

/** +5 while the session stays within its mode's limit; −5 while more than a minute remains. */
export function canAdjust(t: Session, delta: 1 | -1, now: number): boolean {
  if (isExpired(t, now)) return false;
  if (delta > 0) return t.plannedMs + ADJUST_MS <= modeLimitMs(t.mode);
  return remainingAt(t, now) > MIN;
}

/** Change this session's length by five minutes. Never ends a session; never touches Settings. */
export function adjust(t: Session, delta: 1 | -1, now: number): Session {
  if (!canAdjust(t, delta, now)) return t;
  const rem = remainingAt(t, now);
  const next = delta > 0 ? rem + ADJUST_MS : Math.max(rem - ADJUST_MS, MIN);
  const plannedMs = t.plannedMs + (next - rem);
  if (t.status === "running") {
    // close the running stretch here and open a new one, so focusedMs stays exact
    // a carried-over estimate no longer applies once the length is changed by hand
    return { ...t, plannedMs, focusedMs: focusedAt(t, now), remaining: next, endsAt: now + next, creditMs: null };
  }
  return { ...t, plannedMs, remaining: next, creditMs: null };
}

// ---- moving on ----

export function nextModeOf(t: Pick<Session, "mode" | "round">, s: TimerSettings): { mode: Mode; round: number } {
  if (t.mode === "focus") return { mode: t.round % s.roundsBeforeLongBreak === 0 ? "long" : "short", round: t.round };
  return { mode: "focus", round: t.mode === "long" ? 1 : t.round + 1 };
}

/**
 * The session after this one, starting at `at` if its auto-start setting is on. Deterministic.
 * A finished focus opens the check-in on its break; the break's end closes it.
 */
export function advance(t: Session, s: TimerSettings, at: number, finished = true): Session {
  const { mode, round } = nextModeOf(t, s);
  const checkIn = finished && t.mode === "focus" && s.checkIn !== false ? { recordId: t.id, until: at + CHECK_IN_MS } : null;
  const next = { ...freshSession(s, nextId(t.id), mode, round, t.intention), checkIn };
  const auto = mode === "focus" ? s.autoStartFocus : s.autoStartBreaks;
  return auto ? start(next, at) : next;
}

/** Skip moves on with no credit. An expired session is left for `complete()`, which credits it. */
export const skip = (t: Session, s: TimerSettings, now: number) => (isExpired(t, now) ? t : advance(t, s, now, false));
