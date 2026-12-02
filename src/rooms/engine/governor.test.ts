import assert from "node:assert/strict";
import test from "node:test";
import { createGovernor } from "./governor.ts";

test("a slow five-second sample steps down resolution, then fps, then motion", () => {
  const governor = createGovernor(3);
  const steps = [{ dpr: 2, fps: 30 }, { dpr: 1.5, fps: 30 }, { dpr: 1, fps: 30 },
    { dpr: 1, fps: 15 }, { dpr: 1, fps: 0 }, { dpr: 1, fps: 0 }];
  assert.deepEqual(governor.quality, steps[0]);
  for (let step = 1; step < steps.length; step++) {
    for (let frame = 0; frame < 99; frame++) governor.record(7, 50);
    assert.deepEqual(governor.quality, steps[step - 1]);
    assert.deepEqual(governor.record(7, 50), steps[step]);
  }
});

test("an isolated slow draw is tolerated, but missing p95 lowers quality even with a healthy median", () => {
  const governor = createGovernor(1.25);
  for (let frame = 0; frame < 100; frame++) governor.record(frame === 0 ? 20 : 6, 50);
  assert.deepEqual(governor.quality, { dpr: 1.25, fps: 30 });
  for (let frame = 0; frame < 100; frame++) governor.record(frame < 6 ? 13 : 6, 50);
  assert.deepEqual(governor.quality, { dpr: 1, fps: 30 });
});

test("clearing a partial sample keeps quality and starts a fresh window", () => {
  const governor = createGovernor(1);
  for (let frame = 0; frame < 99; frame++) governor.record(16, 50);
  governor.clearSamples();
  assert.deepEqual(governor.record(16, 50), { dpr: 1, fps: 30 });
});
