// The still layers of a room (paper, walls, furniture), printed once per size and resolution
// and kept as one offscreen canvas each (PLAN §6, M4: static layers cached per resize).
import type { Layer, RoomLayout, StoryFrame } from "../types";

export type StillCache = {
  /** The cached canvas for a still layer at this size, dpr, and optional decor variant. */
  get(layer: Layer, layout: RoomLayout, dpr: number, frame: StoryFrame, variant?: string): HTMLCanvasElement | null;
  /** Milliseconds the last re-print took (0 when nothing was printed). */
  lastPrintMs: number;
  clear(): void;
};

export function createStillCache(): StillCache {
  let key = "";
  const canvases = new Map<string, HTMLCanvasElement>();
  const cache: StillCache = {
    lastPrintMs: 0,
    get(layer, layout, dpr, frame, variant = "") {
      const k = `${layout.w}x${layout.h}@${dpr}#${variant}`;
      if (k !== key) {
        cache.clear();
        key = k;
      }
      let cv = canvases.get(layer.id);
      if (!cv) {
        const t0 = performance.now();
        cv = document.createElement("canvas");
        cv.width = Math.round(layout.w * dpr);
        cv.height = Math.round(layout.h * dpr);
        const c = cv.getContext("2d");
        if (!c) return null;
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        layer.draw(c, frame, 0, layout);
        canvases.set(layer.id, cv);
        cache.lastPrintMs += performance.now() - t0;
      }
      return cv;
    },
    clear() {
      // shrinking first lets the browser release the backing memory at once
      canvases.forEach((cv) => {
        cv.width = cv.height = 0;
      });
      canvases.clear();
      key = "";
    },
  };
  return cache;
}
