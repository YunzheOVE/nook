"use client";
// The note-to-tomorrow greeting card over the room (owned by day-panel, PLAN §2.3). It takes
// the top of the room only when it is free: an idle focus with no check-in, so it never shows
// during a focus and never sits on the break card. The rules of when come from store/note.ts.
import { X } from "lucide-react";
import type { Session } from "@/core/schema";
import { useNow } from "@/store/nook";
import { dismissNote, greetingFor, useNote } from "@/store/note";
import { greetingFree } from "./panels/day-format";

export function NoteGreeting({ session }: { session: Session }) {
  const note = useNote();
  const now = useNow(); // a date change while open shows the note at the next idle moment
  if (!note || !now) return null;
  const greeting = greetingFor(note, now, !greetingFree(session));
  if (!greeting || !greetingFree(session)) return null;
  return (
    <section
      aria-label="Note from before"
      data-note-greeting
      className="glass fixed top-[max(72px,calc(var(--header-bottom,64px)+8px))] left-1/2 z-10 grid w-[calc(100%-20px)] max-w-[400px] -translate-x-1/2 grid-cols-[minmax(0,1fr)] gap-1.5 rounded-[18px] px-4 py-3.5 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-top-2 motion-safe:duration-200 motion-safe:ease-[var(--ease-out)] xl:top-4"
    >
      <div className="flex min-w-0 items-start justify-between gap-2">
        <h2 className="m-0 min-w-0 text-[13px] font-bold tracking-[0.12em] text-on-room-2 uppercase">{greeting.title}</h2>
        <button type="button" onClick={dismissNote} className="tint -mt-1 -mr-1 inline-flex h-7 shrink-0 items-center gap-1 rounded-full pr-3 pl-2 text-[13px] font-bold">
          <X aria-hidden="true" className="size-3.5" />
          Dismiss
        </button>
      </div>
      <p className="m-0 font-display text-[19px] leading-snug break-words whitespace-pre-line">{greeting.text}</p>
    </section>
  );
}
