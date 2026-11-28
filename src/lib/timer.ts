// Pure timer state. Time is kept as an end timestamp, never as a ticking counter,
// so the clock stays right in background tabs and survives a reload.
import type { Mode, Settings } from "../config.ts";

export type Status = "idle" | "running" | "paused";

export type TimerState = {
  mode: Mode;
  status: Status;
  endsAt: number | null; // ms epoch while running
  remaining: number; // ms left while idle or paused
  round: number; // which focus session of the cycle (1-based)
  candles: { day: string; count: number }; // focus sessions finished today
};

export const durationOf = (mode: Mode, s: Settings) => s.minutes[mode] * 60_000;

export const dayKey = (now: number) => {
  const d = new Date(now);
  // zero-padded so day keys sort as text
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const initialState = (s: Settings, now: number): TimerState => ({
  mode: "focus",
  status: "idle",
  endsAt: null,
  remaining: durationOf("focus", s),
  round: 1,
  candles: { day: dayKey(now), count: 0 },
});

export const remainingAt = (t: TimerState, now: number) =>
  t.status === "running" && t.endsAt !== null ? Math.max(0, t.endsAt - now) : t.remaining;

export function start(t: TimerState, now: number): TimerState {
  if (t.status === "running") return t;
  return { ...t, status: "running", endsAt: now + t.remaining };
}

export function pause(t: TimerState, now: number): TimerState {
  if (t.status !== "running") return t;
  return { ...t, status: "paused", endsAt: null, remaining: remainingAt(t, now) };
}

export function reset(t: TimerState, s: Settings): TimerState {
  return { ...t, status: "idle", endsAt: null, remaining: durationOf(t.mode, s) };
}

/** Move to the next mode. `finished` is false when the user skips, so no candle is counted. */
export function advance(t: TimerState, s: Settings, now: number, finished: boolean): TimerState {
  const today = dayKey(now);
  let candles = t.candles.day === today ? t.candles : { day: today, count: 0 };
  let next: Mode;
  let round = t.round;
  if (t.mode === "focus") {
    if (finished) candles = { ...candles, count: candles.count + 1 };
    next = round % s.roundsBeforeLongBreak === 0 ? "long" : "short";
  } else {
    next = "focus";
    round = t.mode === "long" ? 1 : round + 1;
  }
  const auto = next === "focus" ? s.autoStartFocus : s.autoStartBreaks;
  const remaining = durationOf(next, s);
  // A session that ended while the tab was closed starts its follow-up from now, not from the past.
  return {
    mode: next,
    round,
    candles,
    status: auto ? "running" : "idle",
    endsAt: auto ? now + remaining : null,
    remaining,
  };
}

/** Called on every tick and on load: finishes the session if its end time has passed. */
export function tick(t: TimerState, s: Settings, now: number): { state: TimerState; finished: Mode | null } {
  if (t.status === "running" && t.endsAt !== null && now >= t.endsAt) {
    return { state: advance(t, s, now, true), finished: t.mode };
  }
  return { state: t, finished: null };
}

/** Jump to a mode from the mode tabs: it starts idle at that mode's full length. */
export function setMode(t: TimerState, s: Settings, mode: Mode): TimerState {
  return { ...t, mode, status: "idle", endsAt: null, remaining: durationOf(mode, s) };
}

/** Apply new durations to an idle timer so Settings changes show at once. */
export function applySettings(t: TimerState, s: Settings): TimerState {
  return t.status === "idle" ? { ...t, remaining: durationOf(t.mode, s) } : t;
}
