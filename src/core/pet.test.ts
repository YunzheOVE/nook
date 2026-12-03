import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_PET, PET_INDEX, PET_KINDS, PET_META, normalizePet } from "./pet.ts";

test("normalizePet accepts valid pet kinds and falls back to the default", () => {
  for (const kind of PET_KINDS) assert.equal(normalizePet(kind), kind);
  assert.equal(normalizePet("fox"), DEFAULT_PET);
  assert.equal(normalizePet(null), DEFAULT_PET);
  assert.equal(normalizePet(42), DEFAULT_PET);
});

test("every pet kind has distinct frame index and non-empty interaction copy", () => {
  const indices = new Set(PET_KINDS.map((k) => PET_INDEX[k]));
  assert.equal(indices.size, PET_KINDS.length);
  for (const kind of PET_KINDS) {
    assert.ok(PET_META[kind].name.length > 0);
    assert.ok(PET_META[kind].label.length > 0);
    assert.ok(PET_META[kind].on.length > 0);
    assert.ok(PET_META[kind].off.length > 0);
  }
});
