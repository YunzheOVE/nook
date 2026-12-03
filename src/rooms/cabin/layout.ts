// Where everything in the Snow Cabin sits, for the landscape and the portrait composition.
// Pure: the drawing layers read the geometry, hit testing and the markers read the anchors.
import type { Box, RoomLayout } from "../types.ts";

export type Rect = [number, number, number, number]; // x0, y0, x1, y1

export type Geometry = {
  W: number; H: number; tall: boolean; u: number;
  win: Rect; panes: Rect[]; frameW: number; floorY: number;
  stove: [number, number]; s: number; mouth: Rect; spout: [number, number];
  table: [number, number]; ts: number; lanternGlass: Rect;
  chair: [number, number]; cs: number;
  pet: [number, number]; ps: number;
};

function geometryOf(W: number, H: number): Geometry {
  const tall = W / H < 1, u = Math.min(W, H * 1.6);
  // Portrait is its own composition: the window high and right of the stove pipe, the stove,
  // table and chair all above the two-row timer bar.
  const win: Rect = tall ? [W * 0.27, H * 0.1, W * 0.87, H * 0.36] : [W * 0.48, H * 0.13, W * 0.8, H * 0.55];
  const floorY = tall ? H * 0.58 : H * 0.74;
  const [x0, y0, x1, y1] = win, mx = (x0 + x1) / 2, my = y0 + (y1 - y0) * 0.55, m = Math.max(2, (x1 - x0) * 0.012);
  const stove: [number, number] = tall ? [W * 0.18, floorY] : [W * 0.16, floorY];
  const s = u * (tall ? 0.16 : 0.105);
  const table: [number, number] = tall ? [W * 0.75, floorY] : [W * 0.68, floorY];
  const ts = u * (tall ? 0.15 : 0.11);
  const lx = table[0] + ts * 0.62, ly = table[1] - ts * 0.78;
  return {
    W, H, tall, u, win, floorY, stove, s, table, ts,
    frameW: Math.max(6, (x1 - x0) * 0.03),
    panes: [[x0, y0, mx - m, my - m], [mx + m, y0, x1, my - m], [x0, my + m, mx - m, y1], [mx + m, my + m, x1, y1]],
    mouth: [stove[0] - s * 0.3, stove[1] - s * 1.02, stove[0] + s * 0.3, stove[1] - s * 0.5],
    spout: [stove[0] + s * 0.42, stove[1] - s * 1.72],
    lanternGlass: [lx - ts * 0.08, ly - ts * 0.3, lx + ts * 0.08, ly - ts * 0.05],
    chair: tall ? [W * 0.45, floorY + (H - floorY) * 0.44] : [W * 0.41, floorY + (H - floorY) * 0.56],
    cs: u * (tall ? 0.19 : 0.125),
    // Companion spot on the warm rust rug beside the armchair, clear of the chair and timer bar
    pet: tall ? [W * 0.8, floorY + (H - floorY) * 0.28] : [W * 0.64, floorY + (H - floorY) * 0.3],
    ps: u * (tall ? 0.135 : 0.068),
  };
}

let last: Geometry | null = null;
/** The geometry for one size, kept for the latest size (every frame asks for the same one). */
export function geometry(W: number, H: number): Geometry {
  if (!last || last.W !== W || last.H !== H) last = geometryOf(W, H);
  return last;
}

const MIN_HIT = 48; // a comfortable touch target, in CSS px
function hitBox(cx: number, cy: number, w: number, h: number): Box {
  const ww = Math.max(MIN_HIT, w), hh = Math.max(MIN_HIT, h);
  return { x: cx - ww / 2, y: cy - hh / 2, w: ww, h: hh };
}
const point = (x: number, y: number): Box => ({ x, y, w: 0, h: 0 });

export function cabinLayout(w: number, h: number): RoomLayout {
  const g = geometry(w, h);
  const [sx, sy] = g.stove, s = g.s;
  const [g0, g1, g2, g3] = g.lanternGlass, ts = g.ts;
  const [x0, y0, x1, y1] = g.win, f = g.frameW;
  const [px, py] = g.pet, ps = g.ps;
  return {
    orientation: g.tall ? "portrait" : "landscape",
    w,
    h,
    anchors: {
      // hit areas: the stove with its kettle, the lantern on the table, the window and its frame, the pet on the rug
      stove: hitBox(sx, sy - s * 0.97, s * 1.4, s * 1.95),
      lantern: hitBox((g0 + g2) / 2, (g1 + g3) / 2 - ts * 0.04, ts * 0.45, ts * 0.6),
      window: hitBox((x0 + x1) / 2, (y0 + y1) / 2, x1 - x0 + f * 2, y1 - y0 + f * 2),
      pet: hitBox(px, py - ps * 0.34, ps * 1.15, ps * 0.96),
      // where each faint marker sits: the stove's top plate, above the lantern, the window's cross, above the pet
      stoveMark: point(sx, sy - s * 1.2),
      lanternMark: point((g0 + g2) / 2, g1 - ts * 0.16),
      windowMark: point((x0 + x1) / 2, y0 + (y1 - y0) * 0.55),
      petMark: point(px, py - ps * 0.72),
    },
  };
}

/** The desk window's view: the stove and its light, at the window's 320 × 200 shape. */
export function cabinFocal(layout: RoomLayout): Box {
  const g = geometry(layout.w, layout.h);
  const w = Math.min(layout.w, g.s * 5.2), h = w * (200 / 320);
  const cx = Math.min(Math.max(g.stove[0] + g.s * 0.9, w / 2), layout.w - w / 2);
  const cy = Math.min(Math.max(g.stove[1] - g.s * 0.9, h / 2), layout.h - h / 2);
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}
