// Finishing a session (PLAN §4.1). Pure, so a reload, a sleeping laptop or two open tabs
// all reach the same state and write one record.
import { KEEP_DAYS, MIN, dayKey, emptyDay, type Days, type Session, type SessionRecord, type Settings } from "./schema.ts";
import type { RoomId } from "./room-alias.ts";
import { advance, focusedAt } from "./timer.ts";

type CompleteSettings = Pick<Settings, "minutes" | "roundsBeforeLongBreak" | "autoStartBreaks" | "autoStartFocus"> &
  Partial<Pick<Settings, "checkIn">>;

/**
 * How late an end may be noticed and still count as "on time". Generous, because a hidden
 * tab's timers can be throttled to about once a minute.
 */
export const FOLLOW_GRACE_MS = 2 * 60_000;

/** `id` and `mode` describe the finished session; `session` is the one that follows it. */
export type Completion = { id: string; session: Session; record: SessionRecord | null; mode: Session["mode"] };

/**
 * Completes a running session whose end has passed; anything else returns null.
 *
 * The follow-up never depends on the exact moment a tab noticed the end, so every tab that
 * completes the same session writes the same state:
 * - noticed on time (within the grace), an auto-started follow-up starts at the end itself;
 * - noticed late (sleep, a closed tab), the follow-up waits, idle, for the person to come back.
 *   Nobody was there for the break, and a focus nobody started must not run or be credited.
 */
export function complete(t: Session, s: CompleteSettings, now: number, room: RoomId): Completion | null {
  if (t.status !== "running" || t.endsAt === null || now < t.endsAt) return null;
  const end = t.endsAt;
  const record: SessionRecord | null =
    t.mode === "focus"
      ? {
          id: t.id,
          start: t.startedAt ?? end - t.plannedMs,
          end,
          minutes: Math.round((t.creditMs ?? focusedAt(t, end)) / MIN),
          estimated: t.estimated,
          intention: t.intention,
          outcome: null,
          room,
        }
      : null;
  const onTime = now - end <= FOLLOW_GRACE_MS;
  const next = advance(t, onTime ? s : { ...s, autoStartBreaks: false, autoStartFocus: false }, end);
  return { id: t.id, session: next, record, mode: t.mode };
}

/**
 * Applies a control (pause, ±5, skip, restart, a mode pick) after completing whatever has
 * already ended, so a click that lands after the end acts on the next session instead of
 * trapping or reviving the finished one.
 */
export function control(
  t: Session, s: CompleteSettings, now: number, room: RoomId, action: (t: Session) => Session,
): { session: Session; completions: Completion[] } {
  const r = catchUp(t, s, now, room);
  return { session: action(r.session), completions: r.completions };
}

/** Completes as many sessions as have ended (normally one). */
export function catchUp(t: Session, s: CompleteSettings, now: number, room: RoomId) {
  const done: Completion[] = [];
  let cur = t;
  for (let i = 0; i < 16; i++) {
    const c = complete(cur, s, now, room);
    if (!c) break;
    done.push(c);
    cur = c.session;
  }
  return { session: cur, completions: done };
}

/** Adds a record to its start day. A record whose id is already there changes nothing. */
export function addRecord(days: Days, r: SessionRecord): Days {
  for (const d of Object.values(days.byDay)) if (d.records.some((x) => x.id === r.id)) return days;
  const key = dayKey(r.start); // a session across midnight counts toward the day it started
  const day = days.byDay[key] ?? emptyDay();
  const byDay = {
    ...days.byDay,
    [key]: { ...day, minutes: day.minutes + r.minutes, sessions: day.sessions + 1, records: [...day.records, r] },
  };
  return { ...days, byDay: prune(byDay, r.end) };
}

/** Drops days older than KEEP_DAYS before `now`. */
export function prune<T>(byDay: Record<string, T>, now: number): Record<string, T> {
  const cutoff = now - KEEP_DAYS * 86_400_000;
  const out: Record<string, T> = {};
  for (const [k, v] of Object.entries(byDay)) {
    const [y, m, d] = k.split("-").map(Number);
    if (new Date(y, m - 1, d).getTime() >= cutoff) out[k] = v;
  }
  return out;
}
