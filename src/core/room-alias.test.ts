import { test } from "node:test";
import assert from "node:assert/strict";
import { aliasRoom, pickRoom, ROOM_IDS } from "./room-alias.ts";

test("every old room id maps to a launch room", () => {
  const expected = {
    tokyo: "study", newyork: "study",
    greenhouse: "greenhouse", kyoto: "greenhouse", deepsea: "greenhouse",
    alps: "cabin", iceland: "cabin", train: "cabin", observatory: "cabin",
    study: "study", cabin: "cabin",
  };
  for (const [old, room] of Object.entries(expected)) assert.equal(aliasRoom(old), room, old);
});

test("unknown ids are ignored", () => {
  for (const id of ["paris", "", "constructor", "__proto__", "toString", null, 3, undefined]) {
    assert.equal(aliasRoom(id), null, String(id));
  }
});

test("until a room is built, its alias falls back to the first finished room", () => {
  assert.equal(pickRoom("tokyo", ["cabin"]), "cabin");
  assert.equal(pickRoom("kyoto", ["cabin", "greenhouse"]), "greenhouse");
  assert.equal(pickRoom("paris", ROOM_IDS), "cabin");
  assert.equal(pickRoom("newyork", ROOM_IDS), "study");
});
