export function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function smoothstep(value: number): number {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
}

export const ROOM_EASE_MS = 1_500;

/** A cubic ease-out: a jump (a touch, a restart) starts moving on the very next frame, then settles. */
export const easeOut = (value: number) => 1 - (1 - clamp01(value)) ** 3;

/** Blend from the displayed value at the start of a transition to the current target. */
export function ease(from: number, target: number, elapsedMs: number): number {
  if (elapsedMs >= ROOM_EASE_MS) return target;
  return from + (target - from) * easeOut(elapsedMs / ROOM_EASE_MS);
}
