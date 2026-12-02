import assert from "node:assert/strict";
import { test } from "node:test";
import { addRecord, complete } from "./complete.ts";
import { today, week } from "./day-log.ts";
import { migrateLog, migrateSession } from "./migrate.ts";
import { finishIntention, setOutcome } from "./ritual.ts";
import { DEFAULT_SETTINGS, MIN, emptyDays } from "./schema.ts";
import { freshSession, pause, start } from "./timer.ts";

const now = new Date(2026, 11, 1, 9).getTime();
const settings = DEFAULT_SETTINGS;

test("today combines migrated totals, focused minutes, check-ins and finished tasks", () => {
  const { days: migrated } = migrateLog({
    days: { "2026-12-01": { minutes: 30, sessions: 1 }, "2026-09-01": { minutes: 20, sessions: 1 } },
  });
  const first = { ...freshSession(settings, "a-1"), intention: "Write intro" };
  const paused = pause(start(first, now), now + 10 * MIN);
  const resumed = start(paused, now + 40 * MIN);
  const completion = complete(resumed, settings, now + 55 * MIN, "cabin");
  assert.ok(completion?.record);

  const carried = migrateSession({ status: "running", endsAt: now + 70 * MIN }, settings, "Read notes", now + 60 * MIN);
  const estimated = complete(carried, settings, now + 70 * MIN, "cabin");
  assert.ok(estimated?.record);

  const recorded = addRecord(addRecord(migrated, completion.record), estimated.record);
  assert.equal(addRecord(recorded, completion.record), recorded);
  assert.equal(recorded.byDay["2026-09-01"], undefined);
  const checked = setOutcome(recorded, first.id, "done");
  const { days } = finishIntention({ intention: first.intention, queue: [] }, checked, now);

  assert.deepEqual(today(days, now), {
    minutes: 80,
    sessions: 3,
    cards: [
      { id: first.id, start: now, minutes: 25, intention: "Write intro", outcome: "done", estimated: false },
      { id: carried.id, start: now + 45 * MIN, minutes: 25, intention: "Read notes", outcome: null, estimated: true },
    ],
    done: ["Write intro"],
    detailsFrom: "2026-12-01",
  });
});

test("the week includes empty days and a streak stops at the first gap", () => {
  const { days } = migrateLog({
    days: {
      "2026-11-24": { minutes: 100, sessions: 4 },
      "2026-11-27": { minutes: 25, sessions: 1 },
      "2026-11-29": { minutes: 25, sessions: 1 },
      "2026-11-30": { minutes: 50, sessions: 2 },
    },
    tasks: [
      { day: "2026-11-24", text: "Too old", done: true },
      { day: "2026-11-28", text: "Finished on a day without focus", done: true },
      { day: "2026-12-01", text: "Finished today", done: true },
    ],
  });
  assert.deepEqual(week(days, now), {
    bars: [
      { day: "2026-11-25", minutes: 0 },
      { day: "2026-11-26", minutes: 0 },
      { day: "2026-11-27", minutes: 25 },
      { day: "2026-11-28", minutes: 0 },
      { day: "2026-11-29", minutes: 25 },
      { day: "2026-11-30", minutes: 50 },
      { day: "2026-12-01", minutes: 0 },
    ],
    streak: 2,
    tasksDone: 2,
  });
  assert.equal(week(days, new Date(2026, 11, 2, 9).getTime()).streak, 0);
  assert.deepEqual(today(emptyDays(), now), { minutes: 0, sessions: 0, cards: [], done: [], detailsFrom: null });
});
