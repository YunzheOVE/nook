import { MIN, type Session, type SoundId, type Sounds } from "../core/schema.ts";
import { progressAt, remainingAt } from "../core/timer.ts";
import { layerGain, LAYER_PEAK_CEILING, unit } from "./mix.ts";
import type { RoomSound } from "./types.ts";

type MixInput = {
  room: RoomSound;
  session: Session;
  now: number;
  sounds: Sounds;
  objects: Readonly<Record<string, boolean>>;
  story: (p: number, rest: number, objects: Readonly<Record<string, boolean>>) => Readonly<Record<string, number>>;
  hasFile: boolean;
  preview: boolean;
};

const WINDOW_BOOST = 10 ** (6 / 20);

export function soundGains({ room, session, now, sounds, objects, story, hasFile, preview }: MixInput) {
  const isBreak = session.mode !== "focus" && session.status !== "idle";
  const p = progressAt(session, now);
  const rest = isBreak ? 1 : 0;
  const left = remainingAt(session, now);
  const frame = story(isBreak ? 1 : p, rest, objects);
  const curve = room.curve(frame, rest, objects);
  const settle = session.status === "idle" ? 1 : isBreak
    ? .85 + .15 * (1 - unit(left / (MIN / 2)))
    : .7 + .3 * unit(left / MIN);
  const gains: Partial<Record<SoundId | "file", number>> = {};
  const fileGain = hasFile ? layerGain(sounds.custom) : 0;
  // Reserve the open-window peak even when shut, using each source's post-trim ceiling.
  let budget = fileGain;
  // A linked object never mutes its channel: the stove left to burn down still crackles, and
  // stoking it raises the fire through the room's curve (frame.stove).
  for (const { id, outside } of room.channels) {
    const level = sounds.off.includes(id)
      ? 0
      : layerGain(isBreak ? room.breakMix[id] ?? 0 : sounds.levels[id]);
    const boost = outside ? WINDOW_BOOST : 1;
    budget += level * boost;
    gains[id] = level * unit(curve[id] ?? 1) * (objects.window ? boost : 1) * settle;
  }
  if (hasFile) gains.file = fileGain * settle;
  const audible = (preview || session.status === "running") && !(isBreak && sounds.pauseOnBreak);
  const divisor = Math.max(1, budget * LAYER_PEAK_CEILING);
  return {
    audible,
    gains: Object.fromEntries(Object.entries(gains).map(([id, gain]) => [id, gain / divisor])),
  };
}

/** Keeps the room mix usable before its drawing module is integrated. */
export const fallbackStory = (p: number, rest: number) => ({
  rain: 1 - .6 * p,
  wind: 1 - .35 * p,
  stove: rest ? 1 : 1 - .65 * p,
  night: p,
});
