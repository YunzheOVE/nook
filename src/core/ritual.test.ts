import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_SETTINGS as s, MIN, dayKey, emptyDays, type Session } from "./schema.ts";
import { addRecord, complete } from "./complete.ts";
import { addTask, addToLine, checkInOpen, closeCheckIn, finishIntention, finishRecorded, moveTask, pickTask, recordIntention, removeTask, setOutcome, suggestionFor } from "./ritual.ts";
import { advance, freshSession, setMode, skip, start } from "./timer.ts";

const T0 = new Date(2026, 11, 1, 9, 0).getTime();
const END = T0 + 25 * MIN;
const focus = (intention = "Essay intro") => start({ ...freshSession(s, "a-1"), intention }, T0);
const finish = (settings = s, at = END) => complete(focus(), settings, at, "cabin")!;

// ---- check-in ----

test("the check-in opens on the break when a focus ends", () => {
  const c = finish();
  assert.deepEqual(c.session.checkIn, { recordId: "a-1", until: END + MIN });
  assert.equal(checkInOpen(c.session, END + 1000), true);
});

test("check-in: answered or closed, it goes away and the outcome is kept", () => {
  const c = finish();
  let days = addRecord(emptyDays(), c.record!);
  days = setOutcome(days, c.session.checkIn!.recordId, "part", "  got halfway ");
  const rec = days.byDay[dayKey(T0)].records[0];
  assert.equal(rec.outcome, "part");
  assert.equal(rec.note, "got halfway");
  assert.equal(checkInOpen(closeCheckIn(c.session), END + 1000), false);
  // closed without an answer: the record says "no answer"
  assert.equal(addRecord(emptyDays(), c.record!).byDay[dayKey(T0)].records[0].outcome, null);
});

test("check-in: expires after 60 s, and at the break's end", () => {
  const c = finish();
  assert.equal(checkInOpen(c.session, END + MIN - 1), true);
  assert.equal(checkInOpen(c.session, END + MIN), false);
  // a 1-minute break that ends after 30 s (−5 leaves a minute; use a 1-minute break setting)
  const quick = { ...s, minutes: { ...s.minutes, short: 1 } };
  const brk = complete(focus(), quick, END, "cabin")!.session;
  const next = complete(brk, quick, brk.endsAt!, "cabin")!.session;
  assert.equal(next.mode, "focus");
  assert.equal(checkInOpen(next, brk.endsAt!), false);
  assert.equal(next.checkIn, null);
  // skipping the break ends it too
  assert.equal(skip(c.session, s, END + 1000).checkIn, null);
});

test("check-in: never present when the next focus starts, however it starts", () => {
  const c = finish();
  const auto = { ...s, autoStartFocus: true };
  const viaMenu = start(setMode(c.session, s, "focus", END + 2000), END + 2000);
  assert.equal(viaMenu.checkIn, null);
  const autoNext = complete(complete(focus(), auto, END, "cabin")!.session, auto, END + 5 * MIN, "cabin")!.session;
  assert.equal(autoNext.mode, "focus");
  assert.equal(autoNext.status, "running");
  assert.equal(autoNext.checkIn, null);
});

test("no check-in when it is off in Settings, or after a skipped focus", () => {
  assert.equal(finish({ ...s, checkIn: false }).session.checkIn, null);
  assert.equal(skip(focus(), s, T0 + MIN).checkIn, null);
});

// ---- intention and queue ----

test("intention rules: Partly, Not yet or no answer keep the intention; Done moves it on", () => {
  const c = finish();
  assert.equal(c.session.intention, "Essay intro"); // stays for any answer but Done
  const r = finishIntention({ intention: c.session.intention, queue: ["Outline", "Read ch. 4"] }, emptyDays(), END);
  assert.deepEqual(r.line, { intention: "Outline", queue: ["Read ch. 4"] });
  assert.deepEqual(r.days.byDay[dayKey(END)].done, ["Essay intro"]);
  const empty = finishIntention({ intention: "  ", queue: ["x"] }, emptyDays(), END);
  assert.deepEqual(empty.line, { intention: "  ", queue: ["x"] }); // nothing to finish
});

test("check-in Done finishes the focus's own task, even after the line changed during the break", () => {
  const c = finish(); // focused on "Essay intro" (Task A)
  const days = setOutcome(addRecord(emptyDays(), c.record!), c.session.checkIn!.recordId, "done");
  const recorded = recordIntention(days, c.session.checkIn!.recordId);
  assert.equal(recorded, "Essay intro");
  // the line was edited to Task B during the break: A is finished, B stays as typed
  const edited = finishRecorded({ intention: "Outline", queue: ["Read ch. 4"] }, recorded!, days, END + 1000);
  assert.deepEqual(edited.line, { intention: "Outline", queue: ["Read ch. 4"] });
  assert.deepEqual(edited.days.byDay[dayKey(END)].done, ["Essay intro"]);
  assert.equal(edited.days.byDay[dayKey(T0)].records[0].intention, "Essay intro");
  assert.equal(edited.days.byDay[dayKey(T0)].records[0].outcome, "done");
  // the line still shows Task A: it moves on to the next queued task as before
  const same = finishRecorded({ intention: " Essay intro ", queue: ["Read ch. 4"] }, recorded!, days, END + 1000);
  assert.deepEqual(same.line, { intention: "Read ch. 4", queue: [] });
  assert.deepEqual(same.days.byDay[dayKey(END)].done, ["Essay intro"]);
  // a focus with no task finishes nothing, and leaves the line alone
  const none = finishRecorded({ intention: "Outline", queue: [] }, "", days, END);
  assert.equal(none.days, days);
  assert.equal(recordIntention(days, "nope"), null);
});

test("manual and auto-started focus use whatever the line holds, even an empty one", () => {
  const auto = { ...s, autoStartFocus: true };
  const brk = complete(focus(""), auto, END, "cabin")!.session;
  const next = complete(brk, auto, brk.endsAt!, "cabin")!;
  assert.equal(next.session.intention, "");
  const t: Session = { ...freshSession(s, "b-1"), intention: "Typed just now" };
  assert.equal(start(t, T0).intention, "Typed just now");
  assert.equal(advance(focus("Carry"), s, END).intention, "Carry");
});

test("queue: add, remove, pick swaps the current intention to the top", () => {
  let q = addTask([], " Read ch. 4 ");
  q = addTask(q, "Outline");
  q = addTask(q, "Outline"); // duplicate
  q = addTask(q, "   "); // empty
  assert.deepEqual(q, ["Read ch. 4", "Outline"]);
  assert.deepEqual(pickTask({ intention: "Essay", queue: q }, 1), { intention: "Outline", queue: ["Essay", "Read ch. 4"] });
  assert.deepEqual(pickTask({ intention: "", queue: q }, 0), { intention: "Read ch. 4", queue: ["Outline"] });
  assert.deepEqual(removeTask(q, 0), ["Outline"]);
  const full = Array.from({ length: 20 }, (_, i) => `t${i}`);
  assert.equal(addTask(full, "one more"), full);
});

test("adding a task: the first becomes this focus, later ones queue, the bar is never blank", () => {
  let line = addToLine({ intention: "", queue: [] }, "  Write the intro ");
  assert.deepEqual(line, { intention: "Write the intro", queue: [] });
  line = addToLine(line, "Outline");
  line = addToLine(line, "Write the intro"); // already this focus
  line = addToLine(line, "Outline"); // duplicate
  line = addToLine(line, "   "); // empty
  assert.deepEqual(line, { intention: "Write the intro", queue: ["Outline"] });
  // a whitespace-only line counts as blank, and a queued copy moves up instead of staying twice
  assert.deepEqual(addToLine({ intention: "  ", queue: ["Send", "Edit"] }, "Edit"), { intention: "Edit", queue: ["Send"] });
  const full = { intention: "Now", queue: Array.from({ length: 20 }, (_, i) => `t${i}`) };
  assert.equal(addToLine(full, "one more"), full);
});

// ---- suggestions ----

test("break suggestions rotate and never repeat twice in a row", () => {
  let t = freshSession({ ...s, autoStartBreaks: false }, "a-1");
  const seen: string[] = [];
  for (let i = 0; i < 40; i++) {
    t = advance(t, { ...s, autoStartBreaks: false }, 0);
    if (t.mode !== "focus") seen.push(suggestionFor(t));
  }
  for (let i = 1; i < seen.length; i++) assert.notEqual(seen[i], seen[i - 1], `break ${i}`);
  assert.ok(new Set(seen).size >= 4);
  assert.match(suggestionFor({ id: "x-8", mode: "long" }), /\w/);
});

test("moveTask swaps a task with its neighbour and stops at the ends", () => {
  const q = ["A", "B", "C"];
  assert.deepEqual(moveTask(q, 1, -1), ["B", "A", "C"]);
  assert.deepEqual(moveTask(q, 1, 1), ["A", "C", "B"]);
  assert.equal(moveTask(q, 0, -1), q);
  assert.equal(moveTask(q, 2, 1), q);
  assert.equal(moveTask(q, 5, 1), q);
});
