import { test } from "node:test";
import assert from "node:assert/strict";
import { barHeights, formatMinutes, greetingFree, longDate, noteDraft, outcomeKey, streakText, syncDraft, weekdayOf } from "./day-format.ts";

test("minutes read as hours and minutes", () => {
  assert.equal(formatMinutes(0), "0 min");
  assert.equal(formatMinutes(45), "45 min");
  assert.equal(formatMinutes(60), "1 h");
  assert.equal(formatMinutes(85), "1 h 25 min");
  assert.equal(formatMinutes(24.6), "25 min");
});

test("day keys read as weekday and date", () => {
  assert.equal(weekdayOf("2026-12-01"), "Tuesday");
  assert.equal(longDate("2026-11-28"), "28 November");
});

test("bars scale to the busiest day and stay flat when empty", () => {
  assert.deepEqual(barHeights([{ minutes: 50 }, { minutes: 0 }, { minutes: 25 }]), [1, 0, 0.5]);
  assert.deepEqual(barHeights([{ minutes: 0 }, { minutes: 0 }]), [0, 0]);
  assert.deepEqual(barHeights([]), []);
});

test("an unanswered check-in reads as no answer", () => {
  assert.equal(outcomeKey(null), "none");
  assert.equal(outcomeKey("part"), "part");
});

test("the streak is a plain fact", () => {
  assert.equal(streakText(0), "No streak right now");
  assert.equal(streakText(1), "1 day with focus");
  assert.equal(streakText(4), "4 days in a row");
});

test("the note field holds only today's note", () => {
  const now = new Date(2026, 11, 1, 15).getTime();
  assert.equal(noteDraft({ v: 2, text: "Call Sam", writtenOn: "2026-12-01", dismissed: false }, now), "Call Sam");
  assert.equal(noteDraft({ v: 2, text: "Old", writtenOn: "2026-11-30", dismissed: false }, now), "");
});

test("the greeting waits for an idle focus with no check-in", () => {
  assert.equal(greetingFree({ mode: "focus", status: "idle", checkIn: null }), true);
  assert.equal(greetingFree({ mode: "focus", status: "running", checkIn: null }), false);
  assert.equal(greetingFree({ mode: "focus", status: "paused", checkIn: null }), false);
  assert.equal(greetingFree({ mode: "short", status: "running", checkIn: null }), false);
  assert.equal(greetingFree({ mode: "focus", status: "idle", checkIn: { recordId: "x", until: 1 } }), false);
});

test("the note field takes a note written in another tab unless it holds its own edit", () => {
  // another tab wrote a note; this field is untouched, so it shows it (and its next keystroke builds on it)
  assert.deepEqual(syncDraft("", "", "From tab A"), { draft: "From tab A", seen: "From tab A" });
  // this field's own write comes back from the store: nothing changes
  assert.deepEqual(syncDraft("Mine", "", "Mine"), { draft: "Mine", seen: "Mine" });
  // an edit the store hasn't seen is kept
  assert.deepEqual(syncDraft("Mine, half typed", "Mine", "From tab A"), { draft: "Mine, half typed", seen: "From tab A" });
  // the other tab clears the note
  assert.deepEqual(syncDraft("From tab A", "From tab A", ""), { draft: "", seen: "" });
  // a field left with only spaces was stored as no note, so it takes the other tab's note
  assert.deepEqual(syncDraft("   ", "", "From tab A"), { draft: "From tab A", seen: "From tab A" });
});
