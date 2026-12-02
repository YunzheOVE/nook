// Saved data for the rebuild (PLAN §4.1). One localStorage key per area, each with `v: 2`.
// Pure: types, defaults and field validators. Nothing here touches storage.
import type { RoomId } from "./room-alias.ts";

export type Mode = "focus" | "short" | "long";
export type Outcome = "done" | "part" | "not" | null;
export type ChimeId = "wind" | "bell" | "bowl" | "off";
export type SoundId = "rain" | "fire" | "cafe" | "brown" | "lofi" | "wind" | "train" | "crickets";
export type MusicTrackId = "cat-cafe" | "moonlit-piano" | "golden-hour" | "blue-hour-jazz" | "ambient-pad";

export const MODES: readonly Mode[] = ["focus", "short", "long"];
export const CHIMES: readonly ChimeId[] = ["wind", "bell", "bowl", "off"];
export const SOUND_IDS: readonly SoundId[] = ["rain", "fire", "cafe", "brown", "lofi", "wind", "train", "crickets"];
export const MUSIC_TRACK_IDS: readonly MusicTrackId[] = ["cat-cafe", "moonlit-piano", "golden-hour", "blue-hour-jazz", "ambient-pad"];

export const KEYS = {
  meta: "nook:meta",
  settings: "nook:settings",
  sounds: "nook:sounds",
  session: "nook:session",
  days: "nook:days",
  queue: "nook:queue",
  note: "nook:note",
  objects: "nook:objects",
} as const;

/** Minutes per mode and rounds per cycle. The same limits bound Settings and ±5. */
export const LIMITS = { focus: [1, 120], short: [1, 30], long: [1, 60], rounds: [2, 8] } as const;
export const MAX_QUEUE = 20;
export const KEEP_DAYS = 60;
export const MIN = 60_000;

export type Meta = { v: 2; migratedAt: number; from: "ws" | "fresh" };

export type Settings = {
  v: 2;
  minutes: Record<Mode, number>;
  roundsBeforeLongBreak: number;
  autoStartBreaks: boolean;
  autoStartFocus: boolean;
  fadeWhileFocusing: boolean;
  checkIn: boolean;
  breakSuggestions: boolean;
  deskWindowOnStart: boolean;
  chime: ChimeId;
  notifications: boolean;
  calmMotion: boolean;
  room: RoomId;
};

export type Sounds = {
  v: 2;
  master: number;
  levels: Record<SoundId, number>;
  off: SoundId[];
  pauseOnBreak: boolean;
  custom: number;
  musicTrack: MusicTrackId;
  musicLink: string;
};

export type Session = {
  v: 2;
  id: string; // new id per session; the next one is derived from it
  mode: Mode;
  status: "idle" | "running" | "paused";
  endsAt: number | null;
  /** Idle or paused: time left. Running: time left when this running stretch began (endsAt − remaining = stretch start). */
  remaining: number;
  plannedMs: number; // this session's length; ±5 changes it
  startedAt: number | null;
  focusedMs: number; // time actually run, pauses excluded, up to the last pause or adjust
  estimated: boolean; // carried over from ws.timer
  /** A carried-over focus is credited as the old app would have: the configured focus length. null: credit focusedMs. */
  creditMs: number | null;
  round: number;
  intention: string;
  checkIn: { recordId: string; until: number } | null;
};

export type SessionRecord = {
  id: string; // = the session id, so a record is written once
  start: number;
  end: number;
  minutes: number;
  estimated: boolean;
  intention: string;
  outcome: Outcome;
  note?: string;
  room: RoomId;
};
export type Day = { minutes: number; sessions: number; records: SessionRecord[]; done: string[] };
export type Days = { v: 2; byDay: Record<string, Day> };
export type Queue = string[];
export type Note = { v: 2; text: string; writtenOn: string; dismissed: boolean };
export type Objects = { v: 2; byRoom: Partial<Record<RoomId, Record<string, boolean>>> };

export const DEFAULT_ROOM: RoomId = "cabin";

export const DEFAULT_SETTINGS: Settings = {
  v: 2,
  minutes: { focus: 25, short: 5, long: 15 },
  roundsBeforeLongBreak: 4,
  autoStartBreaks: true,
  autoStartFocus: false,
  fadeWhileFocusing: true,
  checkIn: true,
  breakSuggestions: true,
  deskWindowOnStart: false,
  chime: "wind",
  notifications: false,
  calmMotion: false,
  room: DEFAULT_ROOM,
};

const silent = Object.fromEntries(SOUND_IDS.map((id) => [id, 0])) as Record<SoundId, number>;

export const DEFAULT_SOUNDS: Sounds = {
  v: 2,
  master: 0.45,
  levels: { ...silent, rain: 0.45, lofi: 0.3 },
  off: [],
  pauseOnBreak: false,
  custom: 0.5,
  musicTrack: "cat-cafe",
  musicLink: "",
};

export const emptyDays = (): Days => ({ v: 2, byDay: {} });
export const emptyDay = (): Day => ({ minutes: 0, sessions: 0, records: [], done: [] });
export const DEFAULT_NOTE: Note = { v: 2, text: "", writtenOn: "", dismissed: true };
export const emptyObjects = (): Objects => ({ v: 2, byRoom: {} });

// ---- validators: each returns the value if valid, otherwise the fallback ----

export const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
export const bool = (x: unknown, fb: boolean) => (typeof x === "boolean" ? x : fb);
export const str = (x: unknown, fb: string) => (typeof x === "string" ? x : fb);
export const oneOf = <T extends string>(x: unknown, list: readonly T[], fb: T): T => (list.includes(x as T) ? (x as T) : fb);
/** A finite number clamped to [lo, hi]; anything else is the fallback. */
export const num = (x: unknown, lo: number, hi: number, fb: number) =>
  typeof x === "number" && Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : fb;
export const int = (x: unknown, lo: number, hi: number, fb: number) => Math.round(num(x, lo, hi, fb));

export const modeLimitMs = (mode: Mode) => LIMITS[mode][1] * MIN;
export const lengthOf = (mode: Mode, s: Pick<Settings, "minutes">) => s.minutes[mode] * MIN;

/** Local calendar day as YYYY-MM-DD, zero-padded so keys sort as text. */
export const dayKey = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
