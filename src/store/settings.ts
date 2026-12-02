"use client";

import { DEFAULT_SETTINGS, type Settings } from "@/core/schema";
import { isFreshStorage, normalizeSettings } from "@/core/settings";
import { applySettings } from "@/core/timer";
import { act, keyStore, sessionStore, settingsStore } from "./nook";

/** Saves a change and updates the current timer if it is idle. */
export function updateSettings(patch: Partial<Omit<Settings, "v">>) {
  const previous = settingsStore.get();
  const next = normalizeSettings({ ...previous, ...patch, minutes: { ...previous.minutes, ...patch.minutes } });
  act((session) => applySettings(session, previous, next));
  settingsStore.set(next);
}

/** Restores the panel defaults after confirmation. The room is picked separately. */
export function resetSettings() {
  const { room } = settingsStore.get();
  updateSettings({ ...DEFAULT_SETTINGS, room });
}

function detectFirstRun() {
  if (typeof window === "undefined") return false;
  try {
    return isFreshStorage(window.localStorage);
  } catch {
    return false;
  }
}

// Migration creates nook:* defaults at the first store read, before Notices mounts.
const firstRun = detectFirstRun();
export const isFirstRun = () => firstRun;

const hintStore = keyStore("nook:hint-seen", (value) => value === true ? true : null, () => false);
export const hintSeen = hintStore.get;
export const subscribeHintSeen = hintStore.subscribe;
export function markHintSeen() {
  if (!hintSeen()) hintStore.set(true);
}

if (firstRun) {
  const unsubscribe = sessionStore.subscribe(() => {
    if (sessionStore.get().startedAt === null) return;
    markHintSeen();
    unsubscribe();
  });
}
