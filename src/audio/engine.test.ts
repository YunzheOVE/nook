import assert from "node:assert/strict";
import { test } from "node:test";
import { SoundEngine } from "./engine.ts";
import { LIMITER_CEILING } from "./limiter.ts";

const tick = () => new Promise((resolve) => setImmediate(resolve));

test("the engine fades from zero, isolates decode failures and reloads on Retry", async (t) => {
  const targets: number[] = [];
  const ramps: [number, number][] = [];
  const graph: object[] = [];
  const param = () => ({
    value: 0,
    cancelAndHoldAtTime: () => {},
    linearRampToValueAtTime: (value: number, time: number) => ramps.push([value, time]),
    setTargetAtTime: (value: number) => targets.push(value),
  });
  class Node {
    gain = param();
    connect(target: Node) { graph.push(target); return target; }
    disconnect() {}
    start() {}
    stop() {}
  }
  const shaper = Object.assign(new Node(), { curve: new Float32Array() });
  class Context {
    currentTime = 4;
    state = "suspended";
    destination = new Node();
    createGain = () => new Node();
    createAnalyser = () => new Node();
    createDynamicsCompressor = () => Object.assign(new Node(), {
      threshold: param(), knee: param(), ratio: param(), attack: param(), release: param(),
    });
    createWaveShaper = () => shaper;
    createBufferSource = () => new Node();
    resume() {
      this.state = "running";
      return Promise.resolve();
    }
    async decodeAudioData() {
      const data = new Float32Array([1, .25, 0]);
      return { length: data.length, sampleRate: 1, numberOfChannels: 1, getChannelData: () => data };
    }
  }
  t.mock.method(globalThis, "fetch", async (url: string) => {
    if (url.endsWith("rain.mp3")) return new Response(null, { status: 404 });
    return new Response(new ArrayBuffer(1));
  });
  const original = Object.getOwnPropertyDescriptor(globalThis, "AudioContext");
  Object.defineProperty(globalThis, "AudioContext", { value: Context, configurable: true });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "AudioContext", original);
    else Reflect.deleteProperty(globalThis, "AudioContext");
  });
  const statuses: string[] = [];
  const loads: [string, boolean][] = [];
  const engine = new SoundEngine((status) => statuses.push(status), (id, ok) => loads.push([id, ok]));
  engine.setMix(.5, { rain: .5, lofi: .5, file: .1 }, "moonlit-piano", new File(["sample"], "sample.wav"));
  engine.resume();
  await tick();
  assert.deepEqual(statuses, ["playing"]);
  assert.equal(ramps[0][1], 7);
  assert.ok(ramps[0][0] > 0);
  assert.ok(graph.includes(shaper));
  assert.ok(graph.includes(engine.getMasterMeter()!));
  assert.ok(Math.abs(Math.max(...shaper.curve) - LIMITER_CEILING) < 1e-7);
  assert.ok(Math.abs(Math.min(...shaper.curve) + LIMITER_CEILING) < 1e-7);
  assert.ok(loads.some(([id, ok]) => id === "lofi" && ok));
  assert.ok(loads.some(([id, ok]) => id === "file" && ok));
  assert.ok(loads.some(([id, ok]) => id === "rain" && !ok));

  // A music failure uses the same slot and Retry path as a failed ambience recording.
  t.mock.restoreAll();
  let attempts = 0;
  t.mock.method(globalThis, "fetch", async () => {
    attempts++;
    return attempts === 1 ? new Response(null, { status: 404 }) : new Response(new ArrayBuffer(1));
  });
  engine.setMix(.5, { lofi: .5 }, "golden-hour", null);
  await tick();
  assert.deepEqual(loads.at(-1), ["lofi", false]);
  engine.retry("lofi");
  await tick();
  assert.deepEqual(loads.at(-1), ["lofi", true]);
  engine.setMix(0, {}, "golden-hour", null);
  assert.equal(targets.at(-1), 0);
});

test("Web Audio unavailable leaves the engine failed and the timer independent", () => {
  const statuses: string[] = [];
  const engine = new SoundEngine((status) => statuses.push(status), () => {});
  engine.resume();
  assert.deepEqual(statuses, ["failed"]);
});
