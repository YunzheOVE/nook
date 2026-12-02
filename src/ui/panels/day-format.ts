// Pure formatting for the Day panel and the note greeting (day-panel, PLAN §2.3, M7).
// The numbers themselves come from core/day-log.ts; this only turns them into words and sizes.
import { dayKey, type Note, type Outcome } from "../../core/schema.ts";

/** 0 → "0 min", 45 → "45 min", 60 → "1 h", 85 → "1 h 25 min". */
export function formatMinutes(m: number): string {
  const total = Math.max(0, Math.round(m));
  const h = Math.floor(total / 60);
  const rest = total % 60;
  if (!h) return `${rest} min`;
  return rest ? `${h} h ${rest} min` : `${h} h`;
}

export const OUTCOME_LABEL: Record<Exclude<Outcome, null> | "none", string> = {
  done: "Done",
  part: "Partly",
  not: "Not yet",
  none: "no answer",
};
export const outcomeKey = (o: Outcome) => o ?? "none";

/** A local YYYY-MM-DD key as a Date at local midnight. */
const fromKey = (key: string) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "Monday" for a day key. */
export const weekdayOf = (key: string) => WEEKDAYS[fromKey(key).getDay()];
/** "28 November" for a day key. */
export const longDate = (key: string) => {
  const d = fromKey(key);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
};

/** Bar heights as 0–1 of the busiest day; all zero when nothing was focused. */
export function barHeights(bars: { minutes: number }[]): number[] {
  const max = Math.max(0, ...bars.map((b) => b.minutes));
  return bars.map((b) => (max ? b.minutes / max : 0));
}

/** "3 days in a row", "1 day", or a gentle line for none. A plain fact, never a score. */
export function streakText(n: number): string {
  if (n <= 0) return "No streak right now";
  return n === 1 ? "1 day with focus" : `${n} days in a row`;
}

/** The note field's starting text: today's note, or empty (yesterday's belongs to the greeting). */
export const noteDraft = (note: Note, now: number) => (note.writtenOn === dayKey(now) ? note.text : "");

/**
 * The note field when the stored note changes (another tab wrote it): the field takes the new
 * text unless it holds an edit the store hasn't seen. `seen` is the stored text the field last
 * matched; the field's own writes come back as `stored === draft` and change nothing. A
 * whitespace-only draft counts as empty, since core/note.ts stores it as no note.
 */
export function syncDraft(draft: string, seen: string, stored: string): { draft: string; seen: string } {
  if (stored === seen) return { draft, seen };
  const saved = draft.trim() ? draft : "";
  return { draft: saved === seen ? stored : draft, seen: stored };
}

/** The note greeting can show only when no focus is under way and no card holds the top of the room. */
export const greetingFree = (s: { mode: string; status: string; checkIn: unknown }) =>
  s.mode === "focus" && s.status === "idle" && !s.checkIn;
