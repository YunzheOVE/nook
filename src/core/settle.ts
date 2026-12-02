// Completing against shared storage (PLAN §4.1). Every tab completes the session that is
// stored, not its own copy: the first tab to write the follow-up wins, and a tab that comes
// later finds that follow-up (not expired) and adopts it. So two tabs that notice the same end
// at different moments, even on either side of the grace window, end with one state and one record.
import { addRecord, control, type Completion } from "./complete.ts";
import type { KV } from "./migrate.ts";
import type { RoomId } from "./room-alias.ts";
import { KEYS, emptyDays, isObj, type Days, type Session, type Settings } from "./schema.ts";

type S = Pick<Settings, "minutes" | "roundsBeforeLongBreak" | "autoStartBreaks" | "autoStartFocus"> &
  Partial<Pick<Settings, "checkIn">>;

export function readJson<T>(kv: KV, key: string, valid: (x: unknown) => x is T): T | null {
  try {
    const raw = kv.getItem(key);
    if (raw === null) return null;
    const x: unknown = JSON.parse(raw);
    return valid(x) ? x : null;
  } catch {
    return null;
  }
}

export const isSession = (x: unknown): x is Session =>
  isObj(x) && x.v === 2 && typeof x.id === "string" && typeof x.status === "string" && typeof x.remaining === "number";
export const isDays = (x: unknown): x is Days => isObj(x) && x.v === 2 && isObj(x.byDay);

export type Settled = { session: Session; completions: Completion[]; days: Days | null };

/**
 * Reads the stored session (falling back to this tab's copy if storage is unreadable),
 * completes whatever has ended, applies `action`, and writes the result back with any new
 * records. Synchronous from read to write, so within a tab nothing interleaves.
 */
export function settle(
  kv: KV, local: Session, s: S, now: number, room: RoomId, action: (t: Session) => Session = (t) => t,
): Settled {
  const stored = readJson(kv, KEYS.session, isSession);
  const r = control(stored ?? local, s, now, room, action);
  let days: Days | null = null;
  const records = r.completions.flatMap((c) => (c.record ? [c.record] : []));
  try {
    if (records.length) {
      days = readJson(kv, KEYS.days, isDays) ?? emptyDays();
      for (const rec of records) days = addRecord(days, rec);
      kv.setItem(KEYS.days, JSON.stringify(days));
    }
    if (r.session !== (stored ?? local) || !stored) kv.setItem(KEYS.session, JSON.stringify(r.session));
  } catch {
    // storage blocked: this tab carries on with its own copy
  }
  return { session: r.session, completions: r.completions, days };
}
