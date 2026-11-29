import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { advanceHybridMotion, HYBRID_ROOMS, railPoint, skyBlend, type HybridRoomDef } from "./hybrid-scene.ts";
import { CODE_ROOMS } from "./code-rooms.ts";

test("each active procedural room has a local WebP scene and normalized effect masks", () => {
  assert.deepEqual(Object.keys(HYBRID_ROOMS).sort(), Object.keys(CODE_ROOMS).sort());
  for (const [id, def] of Object.entries<HybridRoomDef>(HYBRID_ROOMS)) {
    assert.equal(def.src, `/rooms/${id}.webp`);
    const bytes = readFileSync(new URL(`../../public${def.src}`, import.meta.url));
    assert.equal(bytes.toString("ascii", 0, 4), "RIFF");
    assert.equal(bytes.toString("ascii", 8, 12), "WEBP");
    assert.ok(def.glass.length > 0);
    for (const polygon of def.glass) {
      assert.ok(polygon.length >= 3, id);
      for (const point of polygon) {
        assert.ok(point.every((n) => Number.isFinite(n) && n >= 0 && n <= 1), id);
      }
      const area = polygon.reduce((sum, [x, y], i) => {
        const [nx, ny] = polygon[(i + 1) % polygon.length];
        return sum + x * ny - y * nx;
      }, 0);
      assert.ok(Math.abs(area) > .0001, `${id}: empty or degenerate glass mask`);
    }
    for (const [x, y, rx, ry] of [def.lamp.pool, def.lamp.shade, ...def.extraShades ?? []]) {
      assert.ok(x >= 0 && x <= 1 && y >= 0 && y <= 1 && rx > 0 && ry > 0, id);
    }
  }
});

test("hybrid sky blends match the day, sunset and night controls", () => {
  assert.deepEqual(skyBlend(.08), { from: 0, to: 1, amount: 0 });
  assert.deepEqual(skyBlend(.5), { from: 0, to: 1, amount: 1 });
  assert.deepEqual(skyBlend(.92), { from: 1, to: 2, amount: 1 });
  assert.equal(skyBlend(0).amount, 0);
  assert.equal(skyBlend(1).amount, 1);
  assert.ok(Math.abs(skyBlend(.29).amount - .5) < 1e-6);
  assert.ok(Math.abs(skyBlend(.71).amount - .5) < 1e-6);
});

test("Tokyo railway follows its perspective curve and remains inside the image", () => {
  const rail = HYBRID_ROOMS.tokyo.rail;
  assert.deepEqual(railPoint(rail, 0), rail[0]);
  assert.deepEqual(railPoint(rail, 1), rail[3]);
  for (let t = 0; t <= 1; t += .01) {
    const [x, y] = railPoint(rail, t);
    assert.ok(x >= 0 && x <= 1 && y >= 0 && y <= 1);
  }
});

test("calm motion freezes time while allowing lamp and rain to change", () => {
  const initial = { elapsed: 5, lamp: 1, rain: 1, first: false };
  const stopped = advanceHybridMotion(initial, 1, { lamp: false, rain: false, still: true });
  assert.deepEqual(stopped, { elapsed: 5, lamp: 0, rain: 0, first: false });
  const resumed = advanceHybridMotion(stopped, .05, { lamp: true, rain: true, still: false });
  assert.equal(resumed.elapsed, 5.05);
  assert.ok(resumed.lamp > 0 && resumed.lamp < 1);
  assert.ok(resumed.rain > 0 && resumed.rain < 1);
});

test("effects cannot jump ahead after the tab has been hidden", () => {
  const m = advanceHybridMotion({ elapsed: 5, lamp: 0, rain: 0, first: false }, 20, { lamp: true, rain: true, still: false });
  assert.equal(m.elapsed, 5.1);
  assert.ok(m.lamp < 1 && m.rain < 1);
});
