// The Sounds panel's and sound chip's small decisions, kept pure so they can be tested
// (owned by sounds-panel). Types only from elsewhere, so node --test runs it as is.
import type { AudioStatus, Preset, RoomSound } from "../../audio/types.ts";
import type { SoundId, Sounds } from "../../core/schema.ts";

/** A channel's level as heard: 0 while it's switched off. */
export const effective = (s: Sounds, id: SoundId) => (s.off.includes(id) ? 0 : s.levels[id]);

export const isOn = (s: Sounds, id: SoundId) => effective(s, id) > 0;

/** The preset the room's channels match right now, or null for "Your mix". */
export function activePreset(room: RoomSound, s: Sounds): Preset | null {
  return room.presets.find((p) => room.channels.every((c) => Math.abs((p.levels[c.id] ?? 0) - effective(s, c.id)) < 0.01)) ?? null;
}

/** Level a channel comes back at when switched on from silence. */
export const ON_LEVEL = 0.4;

export type LinkState = "empty" | "invalid" | "ok" | "failed";

export function linkState(link: string, embeddable: boolean, failed: boolean): LinkState {
  if (!link.trim()) return "empty";
  if (!embeddable) return "invalid";
  return failed ? "failed" : "ok";
}

export type ChipState = "on" | "muted" | "locked" | "failed";

/**
 * What the sound chip says. Web Audio failing wins (Retry), then Muted. "Tap to resume sound"
 * only shows when something should be playing: a running session, not a break paused for sound.
 */
export function chipState(status: AudioStatus, muted: boolean, playing: boolean): ChipState {
  if (status === "failed") return "failed";
  if (muted || status === "muted") return "muted";
  if (status === "locked" && playing) return "locked";
  return "on";
}

/** Whether the mix should be heard: a running focus, a running break unless paused for breaks, or the panel open. */
export const shouldPlay = (running: boolean, onBreak: boolean, pauseOnBreak: boolean, panelOpen: boolean) =>
  panelOpen || (running && !(onBreak && pauseOnBreak));

export const pct = (v: number) => `${Math.round(v * 100)}%`;
