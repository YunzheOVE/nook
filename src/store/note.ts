"use client";
import { noteForDay, parseNote } from "@/core/note";
import { DEFAULT_NOTE, KEYS, type Note } from "@/core/schema";
import { keyStore, useStore } from "./nook";

export { greetingFor } from "@/core/note";

export const noteStore = keyStore<Note>(KEYS.note, parseNote, () => ({ ...DEFAULT_NOTE }));
export const useNote = () => useStore(noteStore);

/** Writes today's note (an edit the same day replaces it). */
export function writeNote(text: string, now: number) {
  noteStore.get(); // Boot migration before the first write.
  noteStore.set(noteForDay(text, now));
}

/** Hides the greeting for good. */
export function dismissNote() {
  const note = noteStore.get();
  if (!note.dismissed) noteStore.set({ ...note, dismissed: true });
}
