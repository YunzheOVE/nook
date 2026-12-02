// The ritual around a session (PLAN §2.1, M2): the check-in after focus, the intention and
// its queue, finished tasks, and break suggestions. Pure.
import { MAX_QUEUE, dayKey, emptyDay, type Days, type Outcome, type Queue, type Session } from "./schema.ts";

// ---- check-in ----

/** The check-in shows on the break after a focus, until answered, closed, 60 s, or the break's end. */
export const checkInOpen = (t: Session, now: number) => t.checkIn !== null && t.mode !== "focus" && now < t.checkIn.until;

/** Closing without an answer leaves the record's outcome as "no answer". */
export const closeCheckIn = (t: Session): Session => (t.checkIn ? { ...t, checkIn: null } : t);

/** Writes the answer (and an optional one-line note) onto the session's record. */
export function setOutcome(days: Days, recordId: string, outcome: Exclude<Outcome, null>, note = ""): Days {
  for (const [key, day] of Object.entries(days.byDay)) {
    const i = day.records.findIndex((r) => r.id === recordId);
    if (i < 0) continue;
    const text = note.trim().slice(0, 140);
    const record = { ...day.records[i], outcome, ...(text ? { note: text } : {}) };
    const records = day.records.map((r, j) => (j === i ? record : r));
    return { ...days, byDay: { ...days.byDay, [key]: { ...day, records } } };
  }
  return days;
}

// ---- intention, queue, finished tasks ----

export type Line = { intention: string; queue: Queue };

const clean = (s: string) => s.trim().slice(0, 200);

/** Adds a task at the end of the queue; empty text, a duplicate or a full queue change nothing. */
export function addTask(q: Queue, text: string): Queue {
  const t = clean(text);
  if (!t || q.includes(t) || q.length >= MAX_QUEUE) return q;
  return [...q, t];
}

export const removeTask = (q: Queue, i: number): Queue => q.filter((_, j) => j !== i);

/** Moves a queued task one place up (-1) or down (+1); at either end nothing changes. */
export function moveTask(q: Queue, i: number, dir: 1 | -1): Queue {
  const j = i + dir;
  if (i < 0 || i >= q.length || j < 0 || j >= q.length) return q;
  const next = [...q];
  [next[i], next[j]] = [next[j]!, next[i]!];
  return next;
}

/**
 * Adds a task from the Tasks sheet. With nothing on the line it becomes this focus at once, so
 * the bar never sits blank while a task exists; otherwise it joins the end of the queue.
 */
export function addToLine(line: Line, text: string): Line {
  const t = clean(text);
  if (!t || t === clean(line.intention)) return line;
  if (!clean(line.intention)) return { intention: t, queue: line.queue.filter((q) => q !== t) };
  const queue = addTask(line.queue, t);
  return queue === line.queue ? line : { ...line, queue };
}

/** Picks a queued task into the intention line; the current intention goes back to the top. */
export function pickTask(line: Line, i: number): Line {
  const picked = line.queue[i];
  if (picked === undefined) return line;
  const rest = line.queue.filter((_, j) => j !== i);
  const current = clean(line.intention);
  return { intention: picked, queue: current ? [current, ...rest.filter((t) => t !== current)].slice(0, MAX_QUEUE) : rest };
}

/** Done (the check-in or the tick): the intention moves to today's finished tasks, the next one moves up. */
export function finishIntention(line: Line, days: Days, now: number): { line: Line; days: Days } {
  const text = clean(line.intention);
  if (!text) return { line, days };
  const key = dayKey(now);
  const day = days.byDay[key] ?? emptyDay();
  return {
    line: { intention: line.queue[0] ?? "", queue: line.queue.slice(1) },
    days: { ...days, byDay: { ...days.byDay, [key]: { ...day, done: [...day.done, text] } } },
  };
}

/** The intention a finished focus was recorded with, or null when the record is not (yet) here. */
export function recordIntention(days: Days, recordId: string): string | null {
  for (const day of Object.values(days.byDay)) {
    const r = day.records.find((x) => x.id === recordId);
    if (r) return r.intention;
  }
  return null;
}

/**
 * Done on the check-in finishes the task the focus was spent on, not whatever the line holds
 * now. While the line still shows that task it moves on as usual; when it was already changed
 * during the break, the recorded task goes to finished and the line is left as typed.
 */
export function finishRecorded(line: Line, recorded: string, days: Days, now: number): { line: Line; days: Days } {
  const text = clean(recorded);
  if (text === clean(line.intention)) return finishIntention(line, days, now);
  if (!text) return { line, days };
  const key = dayKey(now);
  const day = days.byDay[key] ?? emptyDay();
  return { line, days: { ...days, byDay: { ...days.byDay, [key]: { ...day, done: [...day.done, text] } } } };
}

// ---- break suggestions ----

export const SHORT_BREAK_IDEAS = [
  "Drink a glass of water.",
  "Stand up and stretch your back and shoulders.",
  "Look at something far away for a minute.",
  "Open a real window and breathe some fresh air.",
  "Roll your neck and loosen your hands.",
];
export const LONG_BREAK_IDEAS = [
  "Take a walk, even just around the block.",
  "Make a proper cup of tea, away from the screen.",
  "Eat something, sitting down somewhere else.",
  "Step outside and look at the sky.",
  "Lie down for a few minutes with your eyes closed.",
];

/**
 * One suggestion per break, rotating through the list. Session ids count up by one per session,
 * so consecutive breaks are two apart and land on neighbouring ideas: never the same twice in a row.
 */
export function suggestionFor(t: Pick<Session, "id" | "mode">): string {
  const list = t.mode === "long" ? LONG_BREAK_IDEAS : SHORT_BREAK_IDEAS;
  const n = Number(t.id.slice(t.id.lastIndexOf("-") + 1)) || 0;
  return list[Math.floor(n / 2) % list.length];
}
