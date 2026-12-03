// Prints one frame of a room: its layers in order, the still ones from the cache.
import type { RoomDef, RoomLayout, StoryFrame } from "../types";
import type { StillCache } from "./cache";

/**
 * t is ms since the room started; `calm` freezes it for the layers that move (snow, flicker),
 * so the story still changes while nothing drifts.
 */
export function drawFrame(
  ctx: CanvasRenderingContext2D,
  room: RoomDef,
  layout: RoomLayout,
  frame: StoryFrame,
  t: number,
  calm: boolean,
  dpr: number,
  cache: StillCache,
  variant = "",
) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, layout.w, layout.h);
  for (const layer of room.layers) {
    if (layer.still) {
      const cv = cache.get(layer, layout, dpr, frame, variant);
      if (cv) ctx.drawImage(cv, 0, 0, layout.w, layout.h);
    } else {
      ctx.save();
      layer.draw(ctx, frame, calm && layer.motion ? 0 : t, layout);
      ctx.restore();
    }
  }
}
