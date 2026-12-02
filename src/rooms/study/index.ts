// The study room (owned by the study feature, PLAN §6b). null until the room is built:
// the registry then falls back to the next built room, or the placeholder.
import type { RoomDef } from "../types";

export const room: RoomDef | null = null;
