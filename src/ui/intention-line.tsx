"use client";
// The intention line in the timer bar (PLAN §2.1, §2.3): a tick to mark it done and the one-line
// task for this focus. It is editable at any time, idle or running. When the line is blank but
// tasks wait in the queue, the slot offers the next one ("Next: …") so the bar is never blank
// while tasks exist. The full list lives in the Tasks sheet (the nav's Tasks item).
import { useState } from "react";
import { ArrowUp, Check } from "lucide-react";
import type { Session } from "@/core/schema";
import { finishTask, pickQueued, setIntention, useQueue } from "@/store/nook";

const field = "h-8 min-w-0 flex-1 rounded-lg border border-white/30 bg-white/[0.06] px-2 text-[15px] text-inherit [text-shadow:inherit] transition-[border-color,background-color] duration-150";

export function IntentionLine({ session, ready }: { session: Session; ready: boolean }) {
  const queue = useQueue() ?? [];
  const [editing, setEditing] = useState(false);
  const hasText = session.intention.trim() !== "";
  const next = queue[0];
  // the offer never swaps in under the caret: only once the field is left blank
  const offer = !hasText && !editing && next !== undefined;
  return (
    <div data-geo="intention" className="flex h-9 min-w-0 items-center gap-1.5">
      <button
        type="button"
        data-geo="tick"
        disabled={!ready || !hasText}
        onClick={finishTask}
        aria-label="Mark this task done"
        title="Mark this task done"
        className="tint grid size-7 shrink-0 place-items-center rounded-full"
      >
        <Check aria-hidden="true" className="size-4" />
      </button>
      {offer ? (
        <button
          type="button"
          data-geo="next-task"
          disabled={!ready}
          onClick={() => pickQueued(0)}
          aria-label={`Work on “${next}” now`}
          title={`Work on “${next}” now`}
          className={`${field} flex items-center gap-1.5 border-dashed text-left hover:border-white/60 hover:bg-white/12 active:bg-white/18`}
        >
          <ArrowUp aria-hidden="true" className="size-3.5 shrink-0 opacity-80" />
          <span className="shrink-0 text-on-room-2">Next:</span>
          <span className="min-w-0 truncate font-medium">{next}</span>
        </button>
      ) : (
        <input
          value={session.intention}
          onChange={(e) => setIntention(e.target.value)}
          onFocus={() => setEditing(true)}
          onBlur={() => setEditing(false)}
          readOnly={!ready}
          aria-label="Focus task"
          placeholder="Focus task…"
          maxLength={200}
          autoComplete="off"
          enterKeyHint="done"
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          className={`${field} truncate outline-none placeholder:text-on-room-2 hover:border-white/45 focus-visible:border-ochre focus-visible:bg-white/12`}
        />
      )}
    </div>
  );
}
