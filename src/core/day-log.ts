// Day panel summaries for the history written by session completion and check-ins.
import { dayKey, emptyDay, type Days, type Outcome } from "./schema.ts";

export type DayCard = { id: string; start: number; minutes: number; intention: string; outcome: Outcome; estimated: boolean };

export type Today = { minutes: number; sessions: number; cards: DayCard[]; done: string[]; detailsFrom: string | null };

export type Week = {
  /** Seven days ending today, oldest first: local date key and minutes. */
  bars: { day: string; minutes: number }[];
  streak: number; // consecutive days with a session, ending today or yesterday
  tasksDone: number;
};

export function today({ byDay }: Days, now: number): Today {
  const { minutes, sessions, records, done } = byDay[dayKey(now)] ?? emptyDay();
  const cards = records
    .map(({ id, start, minutes, intention, outcome, estimated }) => ({ id, start, minutes, intention, outcome, estimated }))
    .sort((a, b) => a.start - b.start);
  const keys = Object.keys(byDay).sort();
  const hasAggregateHistory = keys.some((key) => byDay[key].sessions > byDay[key].records.length);
  const detailsFrom = hasAggregateHistory ? keys.find((key) => byDay[key].records.length > 0) ?? null : null;
  return { minutes, sessions, cards, done, detailsFrom };
}

export function week({ byDay }: Days, now: number): Week {
  const date = new Date(now);
  date.setHours(12, 0, 0, 0);
  const ending = date.getDate();
  let tasksDone = 0;
  const bars = Array.from({ length: 7 }, (_, i) => {
    const day = dayKey(new Date(date.getFullYear(), date.getMonth(), ending - 6 + i, 12).getTime());
    tasksDone += byDay[day]?.done.length ?? 0;
    return { day, minutes: byDay[day]?.minutes ?? 0 };
  });

  if (!byDay[dayKey(date.getTime())]?.sessions) date.setDate(ending - 1);
  let streak = 0;
  while (byDay[dayKey(date.getTime())]?.sessions > 0) {
    streak++;
    date.setDate(date.getDate() - 1);
  }
  return { bars, streak, tasksDone };
}
