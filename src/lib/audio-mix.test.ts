import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DEFAULT_SOUNDS } from "../config.ts";
import { bufferTrim, customAudioGain, layerGain, LAYER_PEAK_CEILING, masterGain, MASTER_CEILING, meterBuffer, MIX_TARGETS, sourceTrim } from "./audio-mix.ts";

test("master volume is gentle at normal and old saved settings and retains full control", () => {
  assert.equal(masterGain(0), 0);
  assert.equal(masterGain(1), MASTER_CEILING);
  assert.equal(masterGain(2), MASTER_CEILING);
  assert.equal(masterGain(NaN), 0);
  assert.ok(masterGain(DEFAULT_SOUNDS.master) < .2);
  assert.ok(masterGain(.7) < .7 * .5);
  for (let i = 0; i < 100; i++) assert.ok(masterGain(i / 100) < masterGain((i + 1) / 100));
  assert.equal(layerGain(0), 0);
  assert.equal(layerGain(1), 1);
  assert.equal(customAudioGain(0, 1), 0);
  assert.equal(customAudioGain(1, 1), MASTER_CEILING);
});

test("each source is bounded by its RMS target and a transient peak ceiling", () => {
  for (const target of Object.values(MIX_TARGETS)) {
    for (const [rms, peak] of [[.15, .9], [.03, .7], [.2, .4], [.001, .01]]) {
      const trim = sourceTrim(rms, peak, target);
      assert.ok(rms * trim <= target + 1e-9);
      assert.ok(peak * trim <= LAYER_PEAK_CEILING + 1e-9);
      assert.ok(trim <= 2.5);
    }
  }
  assert.equal(sourceTrim(0, 0, .08), 0);
  assert.equal(sourceTrim(NaN, .8, .08), 0);
});

test("stereo metering includes both channels and does not hide sharp pops", () => {
  const data = [new Float32Array([1, 0]), new Float32Array([0, -.5])];
  const buffer = { numberOfChannels: 2, length: 2, getChannelData: (i: number) => data[i] };
  const { rms, peak } = meterBuffer(buffer);
  assert.equal(rms, Math.sqrt(1.25 / 4));
  assert.equal(peak, 1);
  assert.ok(bufferTrim(buffer, "fire") * peak <= LAYER_PEAK_CEILING);
});

test("replacement ambience is local PCM with a restrained peak and continuous loop boundary", () => {
  for (const name of ["fire-soft", "wind-soft"]) {
    const bytes = readFileSync(new URL(`../../public/sounds/${name}.wav`, import.meta.url));
    assert.equal(bytes.toString("ascii", 0, 4), "RIFF");
    assert.equal(bytes.toString("ascii", 8, 12), "WAVE");
    assert.equal(bytes.readUInt16LE(22), 2); // stereo
    assert.equal(bytes.readUInt32LE(24), 24000);
    assert.equal(bytes.readUInt16LE(34), 16);
    assert.equal(bytes.toString("ascii", 36, 40), "data");
    const samples = bytes.readUInt32LE(40) / 2;
    assert.ok(samples / 2 / 24000 > 15);
    let peak = 0;
    for (let i = 0; i < samples; i++) peak = Math.max(peak, Math.abs(bytes.readInt16LE(44 + i * 2) / 32768));
    assert.ok(peak < .21, `${name} peak is too high`);
    for (let ch = 0; ch < 2; ch++) {
      const first = bytes.readInt16LE(44 + ch * 2);
      const last = bytes.readInt16LE(44 + (samples - 2 + ch) * 2);
      assert.ok(Math.abs(first - last) / 32768 < .025, `${name} has a hard loop edge`);
    }
  }
});
