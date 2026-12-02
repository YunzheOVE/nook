import type { LightId, StoryFrame } from "../types";
import { clamp01 } from "./ease.ts";

/** Ambient plates cross-fade. Each additive pass keeps its own intensity. */
export function lightWeights(frame: StoryFrame, ids: readonly LightId[]) {
  const night = clamp01(frame.night ?? 0);
  return {
    day: 1 - night,
    night,
    lights: Object.fromEntries(ids.map((id) => [id, clamp01(frame[id] ?? 0)])),
  };
}
