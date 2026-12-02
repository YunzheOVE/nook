// Pure maths for the placeholder room: how dark it is, and how the shown value glides there.
import type { Session } from "../core/schema.ts";

/** Dusk is 0, night is 1. Focus runs from dusk-ish to night; a break lifts back towards dusk. */
export function darkness(t: Pick<Session, "mode" | "status">, p: number): number {
  if (t.mode !== "focus") return t.status === "idle" ? 0.35 : 0.35 * (1 - p);
  return 0.15 + 0.85 * p;
}

/** The time constant of the glide: a jump of the whole range settles within about 1.5 s. */
export const EASE_TAU_MS = 270;

/** One step of an exponential glide toward `target`; never overshoots. */
export function easeToward(current: number, target: number, dtMs: number): number {
  const k = 1 - Math.exp(-Math.max(0, dtMs) / EASE_TAU_MS);
  const next = current + (target - current) * k;
  return Math.abs(target - next) < 0.001 ? target : next;
}

export function mixHex(a: string, b: string, t: number): string {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const k = Math.min(1, Math.max(0, t));
  return `#${pa.map((v, i) => Math.round(v + (pb[i] - v) * k).toString(16).padStart(2, "0")).join("")}`;
}
