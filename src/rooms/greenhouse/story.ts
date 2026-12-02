import type { Story } from "../types";
import { smoothstep } from "../engine/ease.ts";

export const story = ((p, rest, objects) => {
  const sun = smoothstep(p);
  const tea = 1 - smoothstep((p - 0.15) / 0.45);
  const kettle = objects.kettle ? 1 : rest;
  const windowOpen = objects.window ? 1 : rest;

  return {
    night: 0.45 * (1 - sun),
    sun,
    mist: 0.85 - 0.77 * smoothstep(p / 0.75),
    tea,
    steam: Math.max(tea, kettle),
    kettle,
    window: (0.25 + 0.55 * sun) * (0.7 + 0.3 * windowOpen),
    windowOpen,
  };
}) satisfies Story;
