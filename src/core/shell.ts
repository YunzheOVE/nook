// Pure text and numbers for the timer shell (PLAN §2.1, M1): the clock, the tab title,
// the mode line with its round dots, and what the live region announces.
import { MIN, type Mode, type Session, type Settings } from "./schema.ts";
import { remainingAt } from "./timer.ts";

export const MODE_LABELS: Record<Mode, string> = { focus: "Focus", short: "Short break", long: "Long break" };

/** MM:SS, rounding seconds up so the clock reads 25:00 at the start and 00:01 in the last second. */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/** The tab title: the time while a session is under way, otherwise the app name. */
export function tabTitle(t: Session, now: number): string {
  if (t.status === "idle") return "Nook";
  const clock = formatClock(remainingAt(t, now));
  return t.status === "paused" ? `${clock} · Paused` : `${clock} · ${MODE_LABELS[t.mode]}`;
}

/** Round dots: how many focus sessions of this cycle are done, out of the cycle's length. */
export function roundDots(t: Pick<Session, "mode" | "round">, s: Pick<Settings, "roundsBeforeLongBreak">) {
  const total = s.roundsBeforeLongBreak;
  const done = t.mode === "long" ? total : t.mode === "short" ? t.round : t.round - 1;
  return { done: Math.min(total, Math.max(0, done)), total };
}

/** The mode line under the clock: "Focus · 2 of 4", "Short break", or "Paused". */
export function modeLine(t: Session, s: Pick<Settings, "roundsBeforeLongBreak">): string {
  if (t.status === "paused") return "Paused";
  if (t.mode === "focus") return `Focus · ${Math.min(t.round, s.roundsBeforeLongBreak)} of ${s.roundsBeforeLongBreak}`;
  return MODE_LABELS[t.mode];
}

const FINISHED: Record<Mode, string> = {
  focus: "Focus done. Time for a break.",
  short: "Break's over. Back to the desk.",
  long: "Long break's over. Ready when you are.",
};
export const finishedText = (mode: Mode) => FINISHED[mode];

/** Whole minutes as the ±5 buttons describe them, e.g. for their accessible names. */
export const minutesText = (ms: number) => `${Math.round(ms / MIN)} minutes`;
