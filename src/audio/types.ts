// Contracts (PLAN §3, §6b step 0): a room's sound. Frozen; sound-core fills src/audio/rooms/*
// and the engine, sounds-panel shows them.
import type { SoundId } from "@/core/schema";
import type { StoryFrame } from "@/rooms/types";

export type Channel = {
  id: SoundId;
  label: string; // "Rain on the roof"
  /** "outside" channels get louder when the room's window is open (§3). */
  outside: boolean;
  /**
   * The room object linked to this channel, if any (stove → fire). Turning the object on brings
   * a silent channel in (store/objects.ts); turning it off never mutes it, the curve does the rest.
   */
  object?: string;
};

export type Preset = { id: string; label: string; levels: Partial<Record<SoundId, number>> };

export type RoomSound = {
  channels: Channel[];
  presets: Preset[];
  /** Break mix: levels used while a break runs. */
  breakMix: Partial<Record<SoundId, number>>;
  /** Gain multiplier per channel from the story frame (0..1), before the user's level and master. */
  curve(frame: StoryFrame, rest: number, objects: Readonly<Record<string, boolean>>): Partial<Record<SoundId, number>>;
};

/** What the sound chip shows (§2.1): locked until a click, failed when Web Audio is out. */
export type AudioStatus = "locked" | "playing" | "muted" | "failed";
