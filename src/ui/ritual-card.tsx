"use client";
// The card at the top of the room after a focus (PLAN §2.1): the check-in ("How did it go?")
// and the break ("Break. Leave the desk."), side by side in time. It floats over the room and
// never blocks anything: the break timer runs while the check-in is open. It sits below the header
// until the screen is wide enough (xl) for it to fit between the room name and the nav.
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { checkInOpen, suggestionFor } from "@/core/ritual";
import type { Outcome, Session, Settings } from "@/core/schema";
import { formatClock } from "@/core/shell";
import { remainingAt } from "@/core/timer";
import { answerCheckIn, checkInTask, dismissCheckIn, useDays, useNow } from "@/store/nook";
import { usePanel } from "./panel-store";

const ANSWERS: { id: Exclude<Outcome, null>; label: string }[] = [
  { id: "done", label: "Done" },
  { id: "part", label: "Partly" },
  { id: "not", label: "Not yet" },
];

export function RitualCard({ session, settings }: { session: Session; settings: Settings }) {
  const now = useNow();
  const asking = checkInOpen(session, now);
  const panelOpen = usePanel() !== null;
  const onBreak = session.mode !== "focus";
  const [note, setNote] = useState("");
  const days = useDays();
  // the focus's own task, even if the line was changed during the break
  const task = days ? checkInTask(session, days) : session.intention;

  // Esc closes the check-in, unless a menu or sheet has it
  useEffect(() => {
    if (!asking || panelOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || (e.target as HTMLElement | null)?.closest("[role=menu], [role=dialog]")) return;
      dismissCheckIn();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [asking, panelOpen]);

  if (!asking && !onBreak) return null;
  const left = formatClock(remainingAt(session, now));
  const status =
    session.status === "running" ? `Back to the desk in ${left}` : session.status === "paused" ? `Break paused · ${left} left` : "Start the break when you get up.";

  return (
    <section
      aria-label={asking ? "How did it go?" : "Break"}
      className="glass fixed top-[max(72px,calc(var(--header-bottom,64px)+8px))] left-1/2 z-10 grid w-[calc(100%-20px)] max-w-[400px] -translate-x-1/2 grid-cols-[minmax(0,1fr)] gap-2.5 rounded-[18px] px-4 py-3.5 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-top-2 motion-safe:duration-200 motion-safe:ease-[var(--ease-out)] xl:top-4"
    >
      {asking && (
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2 border-b border-white/18 pb-3">
          <div className="flex min-w-0 items-start justify-between gap-2">
            <p className="m-0 min-w-0 flex-1 text-[15px] leading-snug">
              <span className="font-bold">How did it go?</span>
              {task.trim() && <span data-checkin-task className="line-clamp-2 [overflow-wrap:anywhere] text-on-room-2" title={task}>{task}</span>}
            </p>
            <button type="button" onClick={dismissCheckIn} aria-label="Close (Esc)" title="Close (Esc)" className="-mt-1 -mr-1.5 grid size-8 shrink-0 place-items-center rounded-full hover:bg-white/12">
              <X aria-hidden="true" className="size-4" />
            </button>
          </div>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="A note for the day (optional)"
            aria-label="A note for the day (optional)"
            maxLength={140}
            className="h-8 min-w-0 border-0 border-b border-white/25 bg-transparent px-0.5 text-[14px] text-inherit outline-none placeholder:text-on-room-2 focus-visible:border-ochre"
          />
          <div className="flex min-w-0 gap-1.5" role="group" aria-label="Answer">
            {ANSWERS.map((a) => (
              <button key={a.id} type="button" onClick={() => answerCheckIn(a.id, note)} className="tint h-9 min-w-0 flex-1 rounded-full text-[14px] font-bold">
                {a.label}
              </button>
            ))}
          </div>
        </div>
      )}
      {onBreak && (
        <div className="grid min-w-0 gap-1">
          <h2 className="m-0 font-display text-[21px] leading-tight font-bold">{session.mode === "long" ? "Long break. Leave the desk." : "Break. Leave the desk."}</h2>
          {settings.breakSuggestions && <p className="m-0 text-[15px]">{suggestionFor(session)}</p>}
          <p className="m-0 text-[14px] tabular-nums text-on-room-2">{status}</p>
        </div>
      )}
    </section>
  );
}
