"use client";
// The first-run state and quiet notices over the room (owned by settings-panel, PLAN §2.1, M8), floating just above
// the timer bar so they never push it: the first-run hint "Things in the room can be touched"
// (gone after the first touch or the first session) with the intention line focused on desktop, and a one-line warning when the browser
// won't save Nook's data. Sound and art failures show on the sound chip and as the room's code
// sketch instead (sounds-panel, cabin); the desk-window toast belongs to desk-window-ui.
import { useEffect, useState } from "react";
import { Hand, TriangleAlert, X } from "lucide-react";
import type { Session } from "@/core/schema";
import { isStorageBlocked } from "@/store/nook";
import { useObjects } from "@/store/objects";
import { hintSeen, isFirstRun, markHintSeen } from "@/store/settings";
import { usePanel } from "./panel-store";

export function Notices({ session }: { session: Session }) {
  const panelOpen = usePanel() !== null;
  const objects = useObjects();
  const started = session.status !== "idle" || session.startedAt !== null;
  const [unseen] = useState(() => !hintSeen());
  const [blockedClosed, setBlockedClosed] = useState(false);
  const bottom = useAboveBar();

  // The first session or the first touch of a room object retires the hint for good.
  const [firstObjects] = useState(objects);
  const touched = objects !== firstObjects;
  const [retired, setRetired] = useState(false);
  if (unseen && !retired && (started || touched)) setRetired(true); // latched: it never comes back this visit
  const hint = unseen && !retired;
  useEffect(() => {
    if (retired) markHintSeen();
  }, [retired]);

  // First run on desktop: the intention line is ready to type in (phones get no keyboard on arrival).
  useEffect(() => {
    if (isFirstRun() && window.matchMedia("(min-width: 640px)").matches) document.querySelector<HTMLInputElement>("[data-geo=intention] input")?.focus();
  }, []);

  const blocked = isStorageBlocked() && !blockedClosed;
  if ((!hint && !blocked) || panelOpen) return null;
  return (
    <div
      className="pointer-events-none fixed inset-x-2.5 z-10 mx-auto flex max-w-[760px] flex-col items-center gap-2 transition-[bottom] duration-200 ease-[var(--ease-out)] sm:inset-x-4"
      style={{ bottom }}
    >
      {blocked && (
        <p role="status" className="glass pointer-events-auto m-0 flex max-w-full items-center gap-2 rounded-full py-1 pr-1 pl-3.5 text-[14px] leading-snug">
          <TriangleAlert aria-hidden="true" className="size-4 shrink-0 text-ochre" />
          <span className="min-w-0">This browser isn&apos;t saving Nook&apos;s data; it lasts until you close the tab.</span>
          <button type="button" aria-label="Close" onClick={() => setBlockedClosed(true)} className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-white/12">
            <X aria-hidden="true" className="size-4" />
          </button>
        </p>
      )}
      {hint && (
        <p
          role="note"
          data-hint="touch"
          className="glass m-0 inline-flex h-8 items-center gap-2 rounded-full px-3.5 text-[14px] motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 motion-safe:duration-200 motion-safe:ease-[var(--ease-out)]"
        >
          <Hand aria-hidden="true" className="size-4 text-ochre" />
          Things in the room can be touched
        </p>
      )}
    </div>
  );
}

/** The distance from the bottom of the window to just above the timer bar (two rows on phones). */
function useAboveBar() {
  const [bottom, setBottom] = useState(96);
  useEffect(() => {
    const bar = document.querySelector<HTMLElement>("[data-geo=bar]");
    if (!bar) return;
    const measure = () => setBottom(window.innerHeight - bar.offsetTop + 10);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(bar);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);
  return bottom;
}
