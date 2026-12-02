import assert from "node:assert/strict";
import test from "node:test";
import { hitTest } from "./hit.ts";
import type { RoomLayout } from "../types";

const objects = [
  { id: "missing", anchor: "missing", initial: false, label: "", on: "", off: "" },
  { id: "window", anchor: "sash", initial: false, label: "", on: "", off: "" },
  { id: "stove", anchor: "firebox", initial: false, label: "", on: "", off: "" },
];

const layouts: RoomLayout[] = [
  { orientation: "landscape", w: 1200, h: 700, anchors: {
    sash: { x: 100, y: 110, w: 200, h: 190 }, firebox: { x: 850, y: 490, w: 140, h: 80 },
  } },
  { orientation: "portrait", w: 390, h: 844, anchors: {
    sash: { x: 140, y: 110, w: 100, h: 160 }, firebox: { x: 25, y: 360, w: 120, h: 110 },
  } },
];

for (const layout of layouts) {
  test(`hit testing uses CSS pixels from the ${layout.orientation} composition`, () => {
    const { sash, firebox } = layout.anchors;
    assert.equal(hitTest(layout, objects, sash.x, sash.y)?.id, "window");
    assert.equal(hitTest(layout, objects, firebox.x + firebox.w / 2, firebox.y + firebox.h / 2)?.id, "stove");
    assert.equal(hitTest(layout, objects, sash.x + sash.w, sash.y), undefined);
    assert.equal(hitTest(layout, objects, 5, 5), undefined);
    assert.equal(hitTest(layout, objects, -1, 50), undefined);
  });
}
