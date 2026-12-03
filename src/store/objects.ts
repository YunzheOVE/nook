"use client";
// Touchable objects per room (PLAN §4.1 nook:objects: stove stoked, window open…), owned by the
// cabin feature. sound-core reads it for linked channels; a touch also retires the first-run hint.
import { playPetSound } from "@/audio/pet";
import type { RoomId } from "@/core/room-alias";
import { KEYS, emptyObjects, isObj, type Objects } from "@/core/schema";
import { ROOMS } from "@/rooms/index";
import { keyStore, useStore } from "./nook";
import { petStore } from "./pet";
import { markHintSeen } from "./settings";
import { muteStore, roomSound, soundsStore, toggleChannel } from "./sounds";

const parse = (x: unknown): Objects | null => (isObj(x) && x.v === 2 && isObj(x.byRoom) ? (x as Objects) : null);
export const objectsStore = keyStore<Objects>(KEYS.objects, parse, emptyObjects);
export const useObjects = () => useStore(objectsStore);

/** This room's object states (missing ones use the object's `initial`). */
export const objectsIn = (o: Objects, room: RoomId): Readonly<Record<string, boolean>> => o.byRoom[room] ?? {};

/** Whether an object is on, falling back to its default. */
export function isOn(o: Objects, room: RoomId, id: string): boolean {
  return objectsIn(o, room)[id] ?? ROOMS[room]?.objects.find((x) => x.id === id)?.initial ?? false;
}

/**
 * Switches one object. Scene and sound change together: the room reads the new state on its
 * next frame, and a channel linked to the object (stove → fire) is brought in if it was silent,
 * so turning the object on is always heard.
 */
export function toggleObject(room: RoomId, id: string) {
  const o = objectsStore.get();
  const on = !isOn(o, room, id);
  objectsStore.set({ ...o, byRoom: { ...o.byRoom, [room]: { ...objectsIn(o, room), [id]: on } } });
  markHintSeen();
  if (!on) return;
  if (id === "pet") {
    if (!muteStore.get()) playPetSound(petStore.get());
    return;
  }
  const sounds = soundsStore.get();
  for (const ch of roomSound(room).channels) {
    if (ch.object === id && (sounds.off.includes(ch.id) || !(sounds.levels[ch.id] > 0))) toggleChannel(ch.id);
  }
}
