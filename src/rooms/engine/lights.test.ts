import assert from "node:assert/strict";
import test from "node:test";
import { lightWeights } from "./lights.ts";

test("ambient plates cross-fade and only requested passes receive independent weights", () => {
  assert.deepEqual(lightWeights({ night: 0.75, stove: 0.8, lantern: 0.7, steam: 1 }, [
    "stove", "lantern", "window",
  ]), { day: 0.25, night: 0.75, lights: { stove: 0.8, lantern: 0.7, window: 0 } });
  assert.deepEqual(lightWeights({}, []), { day: 1, night: 0, lights: {} });
  assert.deepEqual(lightWeights({ night: 1.2, candle: -0.5, lamp: 3 }, ["candle", "lamp"]),
    { day: 0, night: 1, lights: { candle: 0, lamp: 1 } });
});
