"use client";
import { Check } from "lucide-react";
import { streak, week, type FocusLog } from "@/lib/focus-log";
import { dayKey } from "@/lib/timer";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";

type Props = { open: boolean; onOpenChange: (open: boolean) => void; log: FocusLog; now: number };

const dayName = new Intl.DateTimeFormat(undefined, { weekday: "short" });
const hours = (min: number) => (min >= 60 ? `${Math.floor(min / 60)} h ${min % 60} min` : `${min} min`);

export function StatsPanel({ open, onOpenChange, log, now }: Props) {
  const days = week(log, now);
  const today = days[6];
  const weekMinutes = days.reduce((n, d) => n + d.minutes, 0);
  const weekSessions = days.reduce((n, d) => n + d.sessions, 0);
  const max = Math.max(60, ...days.map((d) => d.minutes));
  const run = streak(log, now);
  const weekAgo = dayKey(now - 6 * 86_400_000);
  const done = log.tasks.filter((t) => t.done && t.day >= weekAgo).slice(-8).reverse();

  return (
    <Sheet modal={false} disablePointerDismissal open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="drawer overflow-y-auto">
        <div className="drawer-head">
          <SheetTitle>Stats</SheetTitle>
          <SheetDescription className="sr-only">Your focus over the last 7 days, kept in this browser.</SheetDescription>
        </div>

        <div className="drawer-section stat-tiles">
          <div className="stat"><span className="stat-value">{today.sessions}</span><span className="stat-label">Sessions today</span></div>
          <div className="stat"><span className="stat-value">{hours(today.minutes)}</span><span className="stat-label">Focused today</span></div>
          <div className="stat"><span className="stat-value">{run}</span><span className="stat-label">{run === 1 ? "Day streak" : "Days in a row"}</span></div>
        </div>

        <div className="drawer-section">
          <div className="row-between">
            <p className="drawer-label">This week</p>
            <span className="value">{weekSessions} sessions · {hours(weekMinutes)}</span>
          </div>
          <div className="week-chart" role="img" aria-label={`Minutes focused each day: ${days.map((d) => `${dayName.format(d.date)} ${d.minutes}`).join(", ")}`}>
            {days.map((d, i) => (
              <div key={d.key} className="week-col" data-today={i === 6}>
                <span className="week-min">{d.minutes > 0 ? d.minutes : ""}</span>
                <span className="week-bar" style={{ height: `${Math.max(d.minutes > 0 ? 6 : 2, (d.minutes / max) * 100)}%` }} />
                <span className="week-day">{dayName.format(d.date)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="drawer-section">
          <p className="drawer-label">Finished this week</p>
          {done.length === 0 ? (
            <p className="row-hint">Type what you&apos;re working on, then tick it off under the clock. It shows up here.</p>
          ) : (
            <ul className="task-list">
              {done.map((t) => (
                <li key={t.id} className="task-row static">
                  <span className="task-box" aria-hidden="true"><Check /></span>
                  <span className="task-text">{t.text}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
