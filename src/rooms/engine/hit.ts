import type { RoomLayout, RoomObject } from "../types";

/** x and y are canvas-local CSS pixels, just like the anchors. */
export function hitTest(
  layout: RoomLayout,
  objects: readonly RoomObject[],
  x: number,
  y: number,
): RoomObject | undefined {
  if (x < 0 || y < 0 || x >= layout.w || y >= layout.h) return;

  return objects.find(({ anchor }) => {
    const box = layout.anchors[anchor];
    return box && x >= box.x && x < box.x + box.w && y >= box.y && y < box.y + box.h;
  });
}
