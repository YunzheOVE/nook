// The oracle the acceptance check uses for real exports must agree with the hand-written
// expectations for every fixture, or it can't be trusted on data nobody wrote out by hand.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FIXTURE_NAMES, FIXTURE_NOW, expected, makeFixtures } from "../src/core/fixtures.ts";
import { oracle } from "./ws-oracle.mjs";

test("the oracle matches every hand-written fixture expectation", () => {
  for (const at of [FIXTURE_NOW, FIXTURE_NOW + 7 * 60_000]) {
    const fx = makeFixtures(FIXTURE_NOW);
    for (const name of FIXTURE_NAMES) assert.deepEqual(oracle(fx[name], at), expected(name, FIXTURE_NOW, at), name);
  }
});
