"use client";
// Which sheet is open (Tasks, Sounds, Day, Settings…). The top bar renders the sheet; anything
// else, like the timer bar's Tasks button, can open one.
import { useSyncExternalStore } from "react";

export type Panel = "rooms" | "decor" | "tasks" | "sounds" | "day" | "settings";

let open: Panel | null = null;
const listeners = new Set<() => void>();

export function setPanel(next: Panel | null) {
  if (next === open) return;
  open = next;
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const usePanel = () => useSyncExternalStore(subscribe, () => open, () => null);
