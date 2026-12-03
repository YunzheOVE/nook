import assert from "node:assert/strict";
import test from "node:test";
import { hitTest } from "../engine/hit.ts";
import { cabinFocal, cabinLayout } from "./layout.ts";

const objects = ["stove", "lantern", "window", "pet"].map((id) => ({ id, anchor: id, initial: false, label: id, on: "", off: "" }));
// the space the timer bar takes at the foot of each composition (PLAN §2: one row on desktop, two on phones)
const sizes = [
  { w: 1440, h: 900, bar: 100, orientation: "landscape" },
  { w: 1280, h: 720, bar: 100, orientation: "landscape" },
  { w: 390, h: 844, bar: 150, orientation: "portrait" },
  { w: 360, h: 740, bar: 150, orientation: "portrait" },
];

for (const { w, h, bar, orientation } of sizes) {
  test(`${w}×${h}: every object can be touched at its marker, inside the room and above the bar`, () => {
    const layout = cabinLayout(w, h);
    assert.equal(layout.orientation, orientation);
    // the lantern stands in front of the window's foot on desktop: hit order gives it the touch
    const boxes = objects.map(({ id }) => layout.anchors[id]);
    for (const [i, b] of boxes.entries()) {
      assert.ok(b.w >= 48 && b.h >= 48, `${objects[i].id} is a comfortable target`);
      assert.ok(b.x >= 0 && b.x + b.w <= w && b.y >= 0, `${objects[i].id} inside`);
      assert.ok(b.y + b.h <= h - bar, `${objects[i].id} above the bar`);
      const mark = layout.anchors[`${objects[i].id}Mark`];
      assert.equal(hitTest(layout, objects, mark.x, mark.y)?.id, objects[i].id, `${objects[i].id} marker sits on it`);
    }
    const f = cabinFocal(layout);
    assert.ok(Math.abs(f.w / f.h - 1.6) < 1e-9 && f.x >= 0 && f.y >= 0 && f.x + f.w <= w + 1e-9 && f.y + f.h <= h + 1e-9);
  });
}
