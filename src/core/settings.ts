import { aliasRoom } from "./room-alias.ts";
import { CHIMES, DEFAULT_SETTINGS, LIMITS, bool, int, isObj, oneOf, type Settings } from "./schema.ts";

export function normalizeSettings(value: unknown): Settings {
  const s = isObj(value) ? value : {};
  const m = isObj(s.minutes) ? s.minutes : {};
  const d = DEFAULT_SETTINGS;
  return {
    v: 2,
    minutes: {
      focus: int(m.focus, ...LIMITS.focus, d.minutes.focus),
      short: int(m.short, ...LIMITS.short, d.minutes.short),
      long: int(m.long, ...LIMITS.long, d.minutes.long),
    },
    roundsBeforeLongBreak: int(s.roundsBeforeLongBreak, ...LIMITS.rounds, d.roundsBeforeLongBreak),
    autoStartBreaks: bool(s.autoStartBreaks, d.autoStartBreaks),
    autoStartFocus: bool(s.autoStartFocus, d.autoStartFocus),
    fadeWhileFocusing: bool(s.fadeWhileFocusing, d.fadeWhileFocusing),
    checkIn: bool(s.checkIn, d.checkIn),
    breakSuggestions: bool(s.breakSuggestions, d.breakSuggestions),
    deskWindowOnStart: bool(s.deskWindowOnStart, d.deskWindowOnStart),
    chime: oneOf(s.chime, CHIMES, d.chime),
    notifications: bool(s.notifications, d.notifications),
    calmMotion: bool(s.calmMotion, d.calmMotion),
    room: aliasRoom(s.room) ?? d.room,
  };
}

export function isFreshStorage(storage: Pick<Storage, "length" | "key">): boolean {
  for (let index = 0; index < storage.length; index++) {
    const key = storage.key(index);
    if (key?.startsWith("nook:") || key?.startsWith("ws.")) return false;
  }
  return true;
}
