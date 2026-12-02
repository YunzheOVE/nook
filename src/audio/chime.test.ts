import { test } from "node:test";
import assert from "node:assert/strict";

// a minimal AudioContext that starts suspended and runs after resume()
class FakeCtx extends EventTarget {
  state = "suspended";
  currentTime = 0;
  destination = {};
  resume() {
    return Promise.resolve().then(() => {
      this.state = "running";
      this.dispatchEvent(new Event("statechange"));
    });
  }
  createGain() {
    return { gain: { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: (x: unknown) => x };
  }
  createOscillator() {
    return { type: "", frequency: { value: 0 }, connect: (x: unknown) => x, start() {}, stop() {} };
  }
}
(globalThis as unknown as { window: unknown }).window = { AudioContext: FakeCtx };

const { Chime } = await import("./chime.ts");

test("a schedule made while the context is resuming rings once it runs", async () => {
  const c = new Chime();
  c.unlock(); // the click: the context starts resuming
  const due = Date.now() + 60_000;
  c.schedule("s-1", due, "bell");
  assert.equal(c.covers("s-1"), false);
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(c.covers("s-1"), true);
  assert.equal(c.log.at(-1)?.dueAt, due);
});

test("a cancel while resuming drops the waiting schedule", async () => {
  const c = new Chime();
  c.unlock();
  c.schedule("s-2", Date.now() + 60_000, "bell");
  c.cancel();
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(c.covers("s-2"), false);
});
