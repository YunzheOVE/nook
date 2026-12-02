import assert from "node:assert/strict";
import { test } from "node:test";
import { bufferTrim, layerGain } from "./mix.ts";

// Pinned to the legacy app's values (src/lib/audio-mix.ts, removed at the switch-over).
test("the port keeps the original layer volume curve and RMS/peak trim", () => {
  for (const level of [NaN, -.5, 0, .3, .45, .7, 1, 2]) {
    const u = Number.isFinite(level) ? Math.max(0, Math.min(1, level)) : 0;
    assert.equal(layerGain(level), u ** 1.1);
  }
  const data = new Float32Array([1, .5, 0, -.25]);
  const buffer = { numberOfChannels: 1, length: data.length, getChannelData: () => data };
  const rms = Math.sqrt((1 + .25 + .0625) / 4);
  assert.equal(bufferTrim(buffer, "rain"), Math.min(2.5, .105 / rms, .28 / 1));
});
