// A small record of finished focus sessions and tasks, kept in the browser for Stats and Today's Focus.
import { dayKey } from "./timer.ts";

export type Task = { id: string; text: string; day: string; done: boolean };
export type FocusLog = {
  days: Record<string, { sessions: number; minutes: number }>; // by dayKey
  tasks: Task[];
};

export const EMPTY_LOG: FocusLog = { days: {}, tasks: [] };
const KEEP_DAYS = 60;

export function logSession(log: FocusLog, now: number, minutes: number): FocusLog {
  const day = dayKey(now);
  const prev = log.days[day] ?? { sessions: 0, minutes: 0 };
  const days = { ...log.days, [day]: { sessions: prev.sessions + 1, minutes: prev.minutes + minutes } };
  // keep the log small: drop days older than KEEP_DAYS
  const cutoff = now - KEEP_DAYS * 86_400_000;
  for (const k of Object.keys(days)) {
    const [y, m, d] = k.split("-").map(Number);
    if (new Date(y, m - 1, d).getTime() < cutoff) delete days[k];
  }
  return { ...log, days };
}

/** Tick a task done (adds it if it isn't on today's list yet). Empty text does nothing. */
export function finishTask(log: FocusLog, now: number, text: string): FocusLog {
  const clean = text.trim();
  if (!clean) return log;
  const day = dayKey(now);
  const tasks = log.tasks.filter((t) => t.day === day || dayKey(now - 7 * 86_400_000) <= t.day);
  return { ...log, tasks: [...tasks, { id: `${now}`, text: clean, day, done: true }].slice(-200) };
}

export function toggleTask(log: FocusLog, id: string): FocusLog {
  return { ...log, tasks: log.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) };
}

/** The last 7 days, oldest first, with sessions and minutes (0 for days without any). */
export function week(log: FocusLog, now: number) {
  return Array.from({ length: 7 }, (_, i) => {
    const t = now - (6 - i) * 86_400_000;
    const key = dayKey(t);
    return { key, date: new Date(t), ...(log.days[key] ?? { sessions: 0, minutes: 0 }) };
  });
}

/** Days in a row with at least one session, ending today (or yesterday if today has none yet). */
export function streak(log: FocusLog, now: number) {
  let n = 0;
  let t = now;
  if (!log.days[dayKey(t)]?.sessions) t -= 86_400_000;
  while (log.days[dayKey(t)]?.sessions) {
    n++;
    t -= 86_400_000;
  }
  return n;
}
