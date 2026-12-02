import { DEFAULT_NOTE, dayKey, isObj, type Note } from "./schema.ts";

const weekday = new Intl.DateTimeFormat("en", { weekday: "long" });

export function parseNote(value: unknown): Note | null {
  if (!isObj(value) || value.v !== 2 || typeof value.text !== "string" ||
      typeof value.writtenOn !== "string" || typeof value.dismissed !== "boolean") return null;
  return { v: 2, text: value.text, writtenOn: value.writtenOn, dismissed: value.dismissed };
}

export function noteForDay(text: string, now: number): Note {
  return text.trim() ? { v: 2, text, writtenOn: dayKey(now), dismissed: false } : { ...DEFAULT_NOTE };
}

export function greetingFor(note: Note, now: number, focusing: boolean): { title: string; text: string } | null {
  if (focusing || note.dismissed || !note.text.trim() || note.writtenOn >= dayKey(now)) return null;

  const written = new Date(`${note.writtenOn}T12:00:00`);
  if (!Number.isFinite(written.getTime()) || dayKey(written.getTime()) !== note.writtenOn) return null;
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const from = note.writtenOn === dayKey(yesterday.getTime()) ? "yesterday" : weekday.format(written);
  return { title: `From ${from}`, text: note.text };
}
