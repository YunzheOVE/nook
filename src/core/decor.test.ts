import assert from "node:assert/strict";
import test from "node:test";
import {
  DECOR_PRESETS,
  DEFAULT_DECOR,
  decorCacheKey,
  matchingDecorPreset,
  normalizeDecor,
  presetDecor,
} from "./decor.ts";

test("normalizeDecor fills defaults and rejects invalid fields", () => {
  assert.deepEqual(normalizeDecor(null), DEFAULT_DECOR);
  assert.deepEqual(
    normalizeDecor({
      chair: "club",
      rug: "bad-rug",
      curtains: "off",
      leftWall: "constellation",
      rightWall: "bookcase",
      desk: "drawer",
      sill: "candle",
      garland: true,
      hearthTools: "yes",
    }),
    {
      v: 2,
      chair: "club",
      rug: DEFAULT_DECOR.rug,
      curtains: "off",
      leftWall: "constellation",
      rightWall: "bookcase",
      desk: "drawer",
      sill: "candle",
      garland: true,
      hearthTools: DEFAULT_DECOR.hearthTools,
    },
  );
});

test("every built-in preset round-trips cleanly and custom mixes return null preset", () => {
  const keys = new Set<string>();
  for (const p of DECOR_PRESETS) {
    const full = presetDecor(p.id);
    assert.equal(matchingDecorPreset(full), p.id);
    assert.deepEqual(normalizeDecor(full), full);
    keys.add(decorCacheKey(full));
  }
  assert.equal(keys.size, DECOR_PRESETS.length);
  assert.equal(matchingDecorPreset({ ...DEFAULT_DECOR, garland: !DEFAULT_DECOR.garland }), null);
});
