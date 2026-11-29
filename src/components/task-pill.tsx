"use client";
import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Plus, X } from "lucide-react";
import { useStored } from "@/hooks/use-stored";

const NO_TASKS: string[] = [];
const MAX_QUEUE = 20;

/** The "what are you working on" pill, with a short queue of next tasks that drops down from it. */
export function TaskPill({ task, setTask, locked, onDone }: {
  task: string;
  setTask: (t: string) => void;
  locked: boolean;
  onDone: (text: string) => void;
}) {
  const [queue, setQueue] = useStored("ws.queue", NO_TASKS);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const wrap = useRef<HTMLDivElement>(null);
  const current = task.trim();
  const showList = open && !locked;

  useEffect(() => {
    if (!showList) return;
    const outside = (e: PointerEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", esc);
    };
  }, [showList]);

  const done = () => {
    onDone(current);
    setTask(queue[0] ?? "");
    setQueue((q) => q.slice(1));
  };
  const add = () => {
    const t = draft.trim();
    if (!t) return;
    if (!current) setTask(t);
    else setQueue((q) => [...q, t].slice(0, MAX_QUEUE));
    setDraft("");
  };
  // the picked task goes in the pill; the one it replaces takes its place in the list
  const pick = (i: number) => {
    setTask(queue[i]);
    setQueue((q) => (current ? q.map((t, j) => (j === i ? current : t)) : q.filter((_, j) => j !== i)));
    setOpen(false);
  };
  const drop = (i: number) => setQueue((q) => q.filter((_, j) => j !== i));

  return (
    <div className="task-wrap" ref={wrap}>
      <div className="task-pill" data-locked={locked}>
        {current && (
          <button type="button" className="task-check" aria-label={`Mark "${current}" done`} onClick={done}>
            <Check aria-hidden="true" />
          </button>
        )}
        <label className="sr-only" htmlFor="task">What are you working on?</label>
        <input
          id="task"
          name="task"
          autoComplete="off"
          className="ui-task"
          placeholder="What are you working on?"
          value={task}
          readOnly={locked}
          maxLength={80}
          onChange={(e) => setTask(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
        />
        {!locked && (
          <button
            type="button"
            className="task-more"
            aria-expanded={showList}
            aria-controls="task-queue"
            aria-label={queue.length ? `Next tasks (${queue.length})` : "Add more tasks"}
            onClick={() => setOpen((o) => !o)}
          >
            {queue.length > 0 && <span aria-hidden="true">+{queue.length}</span>}
            <ChevronDown aria-hidden="true" />
          </button>
        )}
      </div>
      {showList && (
        <div className="task-queue" id="task-queue">
          {queue.length > 0 && (
            <ul>
              {queue.map((t, i) => (
                <li key={`${i}-${t}`}>
                  <button type="button" className="task-queue-pick" onClick={() => pick(i)} title="Work on this now">
                    {t}
                  </button>
                  <button type="button" className="task-queue-drop" onClick={() => drop(i)} aria-label={`Remove "${t}"`}>
                    <X aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="task-queue-add">
            <Plus aria-hidden="true" />
            <label className="sr-only" htmlFor="task-add">Add a task</label>
            <input
              id="task-add"
              autoComplete="off"
              autoFocus
              placeholder={queue.length >= MAX_QUEUE ? "List is full" : "Add a task, then Enter"}
              disabled={queue.length >= MAX_QUEUE}
              maxLength={80}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && add()}
            />
          </div>
        </div>
      )}
    </div>
  );
}
