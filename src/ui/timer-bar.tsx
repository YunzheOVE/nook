"use client";
// The glass timer bar (PLAN §2.1): clock, mode line with round dots and the mode menu,
// −5 / Start / +5, Restart and Skip. Every control has a fixed slot, so nothing moves when
// its content changes; the geometry check measures the data-geo boxes.
import { useEffect, useState } from "react";
import { ChevronDown, Pause, Play, RotateCcw, SkipForward } from "lucide-react";
import { MODES, type Mode, type Session, type Settings } from "@/core/schema";
import { MODE_LABELS, formatClock, modeLine, roundDots } from "@/core/shell";
import { adjust, canAdjust, remainingAt, restart, setMode, skip } from "@/core/timer";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { act, useNow } from "@/store/nook";
import { IntentionLine } from "./intention-line";

type Props = { session: Session; settings: Settings; ready: boolean; onToggle: () => void };

export function TimerBar({ session, settings, ready, onToggle }: Props) {
  const running = session.status === "running";
  const label = running ? "Pause" : session.status === "paused" ? "Resume" : "Start";
  const lift = useKeyboardLift();
  return (
    <section
      aria-label="Timer"
      data-geo="bar"
      style={{ transform: lift ? `translateY(${-lift}px)` : undefined }}
      className="glass fixed inset-x-2.5 bottom-2.5 z-20 mx-auto grid max-w-[760px] grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2.5 rounded-[20px] px-3.5 py-2.5 sm:inset-x-4 sm:bottom-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:py-2.5 sm:pl-5 sm:pr-3"
    >
      <Clock session={session} />
      <div className="grid min-w-0 gap-1">
        <IntentionLine session={session} ready={ready} />
        <ModeMenu session={session} settings={settings} ready={ready} />
      </div>
      <div className="col-span-2 flex items-center justify-between gap-1.5 sm:col-span-1 sm:justify-end" role="group" aria-label="Timer controls">
        <IconButton geo="restart" label="Restart" disabled={!ready || session.status === "idle"} onClick={() => act((t, at) => restart(t, settings, at))}>
          <RotateCcw aria-hidden="true" className="size-[18px]" />
        </IconButton>
        <AdjustButton session={session} delta={-1} ready={ready} />
        <button
          type="button"
          data-geo="primary"
          onClick={onToggle}
          disabled={!ready}
          aria-keyshortcuts="Space"
          className="inline-flex h-11 min-w-0 flex-1 items-center justify-center gap-2 rounded-full bg-rust px-3 text-[15px] font-bold text-rust-ink transition-[background-color,scale] duration-200 [text-shadow:none] hover:bg-[#9c4430] min-[360px]:px-5 active:scale-[0.97] disabled:opacity-60 sm:w-[8.5rem] sm:flex-none"
        >
          {running ? <Pause aria-hidden="true" className="size-4 shrink-0 fill-current" /> : <Play aria-hidden="true" className="size-4 shrink-0 fill-current" />}
          {/* the narrowest phones keep the icon; the label stays for screen readers */}
          <span className="max-[359px]:sr-only">{label}</span>
        </button>
        <AdjustButton session={session} delta={1} ready={ready} />
        <IconButton geo="skip" label="Skip to the next session" disabled={!ready} onClick={() => act((t, at) => skip(t, settings, at))}>
          <SkipForward aria-hidden="true" className="size-[18px]" />
        </IconButton>
      </div>
    </section>
  );
}

/** Only this text follows the 4 Hz tick. Tabular figures in a fixed box: the clock never reflows. */
function Clock({ session }: { session: Session }) {
  const now = useNow();
  const ms = remainingAt(session, now);
  return (
    <p
      data-geo="clock"
      className="m-0 w-[5.6ch] font-display text-[40px] leading-none font-bold tabular-nums tracking-[0.01em] sm:text-[44px]"
      role="timer"
      aria-label={`${formatClock(ms)} left`}
    >
      {formatClock(ms)}
    </p>
  );
}

function ModeMenu({ session, settings, ready }: { session: Session; settings: Settings; ready: boolean }) {
  const { done, total } = roundDots(session, settings);
  const pick = (m: Mode) => act((t, at) => (t.mode === m && t.status === "idle" ? t : setMode(t, settings, m, at)));
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        data-geo="mode"
        disabled={!ready}
        aria-label={`${modeLine(session, settings)}. ${done} of ${total} focus sessions done before a long break. Change session type`}
        className="group flex w-full max-w-[13.5rem] min-w-0 items-center gap-2 justify-self-start rounded-full px-2 py-1 text-left transition-colors hover:bg-white/10 data-[popup-open]:bg-white/10"
      >
        <span className="grid min-w-0 gap-1">
          <span className="truncate text-[15px] font-medium leading-none">{modeLine(session, settings)}</span>
          <span className="flex gap-1.5" aria-hidden="true">
            {Array.from({ length: total }, (_, i) => (
              <span key={i} className={`size-[7px] rounded-full border border-on-room/70 ${i < done ? "bg-ochre border-ochre" : ""}`} />
            ))}
          </span>
        </span>
        <ChevronDown aria-hidden="true" className="ml-auto size-4 shrink-0 opacity-75 transition-transform group-data-[popup-open]:rotate-180" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side="top"
        sideOffset={10}
        className="w-48 rounded-2xl border border-sheet-line bg-sheet p-1.5 text-sheet-ink shadow-[0_18px_40px_-18px_rgb(10_12_30/0.6)] [text-shadow:none]"
      >
        {MODES.map((m) => (
          <DropdownMenuItem
            key={m}
            onClick={() => pick(m)}
            data-active={session.mode === m}
            className="flex cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 text-[15px] outline-none data-[highlighted]:bg-ink/8 data-[active=true]:font-bold"
          >
            {MODE_LABELS[m]}
            <span className="text-sm tabular-nums text-sheet-muted">{settings.minutes[m]} min</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function AdjustButton({ session, delta, ready }: { session: Session; delta: 1 | -1; ready: boolean }) {
  const now = useNow(); // −5 turns off when a minute or less remains
  const ok = ready && canAdjust(session, delta, now);
  return (
    <button
      type="button"
      data-geo={delta > 0 ? "plus" : "minus"}
      disabled={!ok}
      aria-label={delta > 0 ? "+5 minutes" : "−5 minutes"}
      onClick={() => act((t, at) => adjust(t, delta, at))}
      className="tint h-11 w-[3.25rem] shrink-0 rounded-full text-[15px] font-bold tabular-nums"
    >
      {delta > 0 ? "+5" : "−5"}
    </button>
  );
}

function IconButton({ geo, label, disabled, onClick, children }: { geo: string; label: string; disabled: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" data-geo={geo} aria-label={label} title={label} disabled={disabled} onClick={onClick} className="tint inline-grid size-11 shrink-0 place-items-center rounded-full">
      {children}
    </button>
  );
}

/**
 * On phones the keyboard never reflows the room: the canvas keeps the layout viewport, and only
 * the bar lifts above the keyboard as one block, by the height the visual viewport lost.
 */
function useKeyboardLift() {
  const [lift, setLift] = useState(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => setLift(Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)));
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, []);
  return lift;
}
