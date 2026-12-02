// Contracts (PLAN §6b step 0): the room registry. Frozen: a room feature only fills its own
// src/rooms/<id>/index.ts, and the room shows up here without editing this file.
import { ROOM_IDS, type RoomId } from "@/core/room-alias";
import type { RoomDef } from "./types";
import { room as cabin } from "./cabin";
import { room as greenhouse } from "./greenhouse";
import { room as study } from "./study";

export const ROOMS: Record<RoomId, RoomDef | null> = { cabin, greenhouse, study };

export const ROOM_NAMES: Record<RoomId, string> = { cabin: "Snow Cabin", greenhouse: "Greenhouse", study: "Rain Study" };

/**
 * Rooms that can be shown. The cabin counts as built from the start (the placeholder stands in
 * for it until the cabin feature lands), so every saved or linked room falls back to it (§2.4).
 */
export const BUILT_ROOMS: readonly RoomId[] = ROOM_IDS.filter((id) => id === "cabin" || ROOMS[id] !== null);
