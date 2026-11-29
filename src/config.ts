// Defaults for Nook. Change a value here to change what a new visitor starts with;
// anyone can still override these in the in-app Settings and Sounds panels.
import { DEFAULT_MUSIC_TRACK, type MusicTrackId } from "./lib/music-tracks.ts";

export type Mode = "focus" | "short" | "long";
export type SoundId = "rain" | "fire" | "cafe" | "brown" | "lofi" | "wind" | "train" | "crickets";
export type Sky = "day" | "sunset" | "night" | "clock"; // "clock" follows the time where you are
export type ChimeId = "wind" | "bell" | "bowl" | "off";

export type Settings = {
  minutes: Record<Mode, number>;
  roundsBeforeLongBreak: number;
  autoStartBreaks: boolean;
  autoStartFocus: boolean;
  autoFade: boolean; // dim the controls while a focus session runs
  sky: Sky; // the time of day outside the window
  chimeSound: ChimeId;
  notifications: boolean;
  scene: string; // a room id from src/rooms.ts
  calmMotion: boolean; // stops rain and flicker; also follows the system's reduced-motion setting
};

export type SoundSettings = {
  master: number; // 0..1
  levels: Record<SoundId, number>; // 0..1 per sound, kept while a sound is switched off
  off: SoundId[]; // sounds switched off with their toggle
  pauseOnBreak: boolean;
  custom: number; // 0..1, volume of your own audio file (chosen each visit)
  musicTrack: MusicTrackId; // selected built-in track, independent of room presets
  musicLink: string; // YouTube or Spotify link, played in a small embedded player
};

export const DEFAULT_SETTINGS: Settings = {
  minutes: { focus: 25, short: 5, long: 15 },
  roundsBeforeLongBreak: 4,
  autoStartBreaks: true,
  autoStartFocus: false,
  autoFade: true,
  sky: "sunset",
  chimeSound: "wind",
  notifications: false,
  scene: "greenhouse",
  calmMotion: false,
};

const silent: Record<SoundId, number> = { rain: 0, fire: 0, cafe: 0, brown: 0, lofi: 0, wind: 0, train: 0, crickets: 0 };
export const levelsOf = (partial: Partial<Record<SoundId, number>>) => ({ ...silent, ...partial });

/** Switch one sound on or off; switching on a silent one gives it a sensible starting level. */
export function switchSound(s: SoundSettings, id: SoundId, on: boolean): SoundSettings {
  if (!on) return { ...s, off: [...s.off, id] };
  const levels = s.levels[id] > 0 ? s.levels : { ...s.levels, [id]: 0.28 };
  return { ...s, levels, off: s.off.filter((x) => x !== id) };
}

export const DEFAULT_SOUNDS: SoundSettings = {
  master: 0.45,
  levels: levelsOf({ rain: 0.45, lofi: 0.3 }),
  off: [],
  pauseOnBreak: false,
  custom: 0.5,
  musicTrack: DEFAULT_MUSIC_TRACK,
  musicLink: "",
};

export const SKY_LABELS: Record<Sky, string> = { day: "Day", sunset: "Sunset", night: "Night", clock: "My clock" };

export const CHIME_LABELS: Record<ChimeId, string> = {
  wind: "Soft wind chime",
  bell: "Two-note bell",
  bowl: "Singing bowl",
  off: "No sound",
};

export const MODE_LABELS: Record<Mode, string> = {
  focus: "Focus",
  short: "Short break",
  long: "Long break",
};

export const LIMITS = {
  focus: [1, 120],
  short: [1, 30],
  long: [1, 60],
  rounds: [2, 8],
} as const;
