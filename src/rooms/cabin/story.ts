import type { Story } from "../types";
import { clamp01, smoothstep } from "../engine/ease.ts";

/** An un-stoked stove at the start of a focus burns at this resting level, so a stoke always shows. */
export const STOVE_REST = 0.62;
/** …and burns down to this by the end of the focus. */
export const STOVE_LOW = 0.15;
/** A break warms the room: an untouched lantern glows low, so lighting it always shows. */
export const LANTERN_REST = 0.32;

// Touched objects sit above whatever the room does on its own in every mode (idle, focus,
// paused, break): a break brings the stove back to its resting burn and the lantern to a low
// glow, never to full, so stoking or lighting one always makes a clear jump.

export const story = ((p, rest, objects) => {
  const night = smoothstep(p);
  const embers = STOVE_REST - (STOVE_REST - STOVE_LOW) * smoothstep((p - 0.05) / 0.95);
  const stove = objects.stove ? 1 : embers + (STOVE_REST - embers) * rest;
  const windowOpen = Number(!!objects.window);
  const pet = Number(!!objects.pet);
  const petSleep = pet ? 0 : smoothstep((p - 0.15) / 0.75) * (1 - rest);

  return {
    night,
    stove,
    moon: smoothstep((p - 0.1) / 0.9),
    snow: (0.25 + 0.75 * smoothstep(p / 0.85)) * (1 - 0.5 * rest),
    drift: night,
    lantern: objects.lantern ? 1 : LANTERN_REST * rest,
    window: (0.18 + 0.4 * night) * (0.7 + 0.3 * windowOpen),
    windowOpen,
    steam: clamp01(rest),
    pet,
    petSleep,
  };
}) satisfies Story;
