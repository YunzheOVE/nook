import assert from "node:assert/strict";
import { test } from "node:test";
import { greetingFor, noteForDay, parseNote } from "./note.ts";

const at = (day: number, hour = 9) => new Date(2026, 11, day, hour).getTime();
const text = "Start with the outline";
const note = noteForDay(text, at(1));

test("the note greets on a later local day, including after skipped days", () => {
  assert.equal(greetingFor(note, at(1, 23), false), null);
  assert.deepEqual(greetingFor(note, at(2, 0), false), { title: "From yesterday", text });
  assert.deepEqual(greetingFor(note, at(4), false), { title: "From Tuesday", text });
  assert.equal(greetingFor(note, at(0), false), null);
});

test("the greeting survives reload until dismissal", () => {
  const reload = (value: typeof note) => parseNote(JSON.parse(JSON.stringify(value)))!;
  assert.deepEqual(greetingFor(reload(note), at(2), false), { title: "From yesterday", text });
  assert.equal(greetingFor(reload({ ...note, dismissed: true }), at(3), false), null);
});

test("the latest edit replaces the note and a blank edit clears it", () => {
  const edited = noteForDay("Read the outline", at(1, 10));
  assert.equal(edited.writtenOn, note.writtenOn);
  assert.equal(greetingFor(edited, at(2), false)?.text, "Read the outline");
  const newer = noteForDay("Polish the outline", at(2));
  assert.equal(greetingFor(newer, at(2), false), null);
  assert.equal(greetingFor(newer, at(3), false)?.text, "Polish the outline");
  assert.equal(greetingFor(noteForDay(" ", at(2)), at(3), false), null);
});

test("midnight during focus waits for the next idle moment", () => {
  assert.equal(greetingFor(note, at(2, 0), true), null);
  assert.deepEqual(greetingFor(note, at(2, 0), false), { title: "From yesterday", text });
});
