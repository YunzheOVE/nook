import type { Story } from "../types";
import { smoothstep } from "../engine/ease.ts";

export const story = ((p, rest, objects) => {
  const night = smoothstep(p);
  const candleHeight = 1 - 0.9 * p;
  const windowOpen = objects.window ? 1 : rest;

  return {
    night,
    candleHeight,
    candle: candleHeight * (1 - rest),
    city: 1 - smoothstep((p - 0.15) / 0.85),
    rain: (1 - 0.75 * smoothstep((p - 0.55) / 0.45)) * (1 - 0.6 * rest),
    lamp: objects.lamp ? 1 : rest,
    window: (0.8 - 0.55 * night) * (0.7 + 0.3 * windowOpen),
    windowOpen,
    steam: Math.max(1 - smoothstep((p - 0.2) / 0.5), rest),
  };
}) satisfies Story;
