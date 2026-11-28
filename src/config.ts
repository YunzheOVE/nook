// Defaults for Nook. Change a value here to change what a new visitor starts with;
// anyone can still override these in the in-app Settings and Sounds panels.

export type Mode = "focus" | "short" | "long";
export type SceneId = "study" | "xmas" | "cafe" | "forest";
export type SoundId = "rain" | "fire" | "cafe" | "brown" | "lofi";

export type Settings = {
  minutes: Record<Mode, number>;
  roundsBeforeLongBreak: number;
  autoStartBreaks: boolean;
  autoStartFocus: boolean;
  chime: boolean;
  notifications: boolean;
  scene: SceneId;
  calmMotion: boolean; // stops rain and flicker; also follows the system's reduced-motion setting
};

export type SoundSettings = {
  master: number; // 0..1
  levels: Record<SoundId, number>; // 0..1 per sound
  custom: number; // 0..1, volume of your own audio file (chosen each visit)
  musicLink: string; // YouTube or Spotify link, played in a small embedded player
};

export const DEFAULT_SETTINGS: Settings = {
  minutes: { focus: 25, short: 5, long: 15 },
  roundsBeforeLongBreak: 4,
  autoStartBreaks: true,
  autoStartFocus: false,
  chime: true,
  notifications: false,
  scene: "study",
  calmMotion: false,
};

export const DEFAULT_SOUNDS: SoundSettings = {
  master: 0.6,
  levels: { rain: 0.5, fire: 0, cafe: 0, brown: 0, lofi: 0.3 },
  custom: 0.6,
  musicLink: "",
};

export const SOUND_LABELS: Record<SoundId, string> = {
  rain: "Rain",
  fire: "Fireplace",
  cafe: "Café murmur",
  brown: "Brown noise",
  lofi: "Lo-fi pad",
};

export const SCENE_LABELS: Record<SceneId, string> = {
  study: "Rainy study",
  xmas: "Christmas cabin",
  cafe: "Café",
  forest: "Forest cabin",
};

// Picking a room also switches to the sound mix that belongs to it.
export const SCENE_SOUNDS: Record<SceneId, Record<SoundId, number>> = {
  study: { rain: 0.55, fire: 0, cafe: 0, brown: 0, lofi: 0.3 },
  xmas: { rain: 0, fire: 0.6, cafe: 0, brown: 0.15, lofi: 0.3 },
  cafe: { rain: 0.25, fire: 0, cafe: 0.5, brown: 0, lofi: 0.35 },
  forest: { rain: 0.6, fire: 0.15, cafe: 0, brown: 0.1, lofi: 0.15 },
};

export const SOUND_PRESETS: { name: string; levels: Record<SoundId, number> }[] = [
  { name: "Rainy night", levels: { rain: 0.6, fire: 0, cafe: 0, brown: 0, lofi: 0.3 } },
  { name: "Fireside", levels: { rain: 0.2, fire: 0.6, cafe: 0, brown: 0, lofi: 0.2 } },
  { name: "Late café", levels: { rain: 0.15, fire: 0, cafe: 0.5, brown: 0, lofi: 0.35 } },
  { name: "Deep focus", levels: { rain: 0, fire: 0, cafe: 0, brown: 0.55, lofi: 0 } },
];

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
