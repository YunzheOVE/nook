// The three launch rooms, and the map from today's room ids to them (PLAN §2.4).
// Used for saved settings and for `?room=` links alike.

export type RoomId = "study" | "greenhouse" | "cabin";
export const ROOM_IDS: readonly RoomId[] = ["cabin", "greenhouse", "study"]; // build order: M4, M9, M10

const ALIASES: Record<string, RoomId> = {
  study: "study",
  greenhouse: "greenhouse",
  cabin: "cabin",
  tokyo: "study",
  newyork: "study",
  kyoto: "greenhouse",
  deepsea: "greenhouse",
  alps: "cabin",
  iceland: "cabin",
  train: "cabin",
  observatory: "cabin",
};

/** The new room an old or new id stands for, or null for an unknown id (which callers ignore). */
export function aliasRoom(id: unknown): RoomId | null {
  if (typeof id !== "string") return null;
  return Object.hasOwn(ALIASES, id) ? ALIASES[id] : null;
}

/**
 * The room to show: the alias target if that room is built, otherwise the first built room
 * (the Snow Cabin, which is finished first). `available` lists the rooms built so far.
 */
export function pickRoom(id: unknown, available: readonly RoomId[], fallback: RoomId = "cabin"): RoomId {
  const target = aliasRoom(id);
  if (target && available.includes(target)) return target;
  return available.includes(fallback) ? fallback : (available[0] ?? fallback);
}
