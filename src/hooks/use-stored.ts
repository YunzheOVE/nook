"use client";
import { useCallback, useMemo, useSyncExternalStore } from "react";

const EVENT = "ws-storage";

const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb); // other tabs
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
};

// Backup for browsers that block storage: settings then last for this visit only.
const memory = new Map<string, string>();

const readRaw = (key: string) => {
  try {
    return localStorage.getItem(key) ?? memory.get(key) ?? null;
  } catch {
    return memory.get(key) ?? null;
  }
};

function parse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    // Merge so values saved by an older version pick up new defaults.
    return typeof fallback === "object" && fallback && !Array.isArray(fallback) ? { ...fallback, ...parsed } : parsed;
  } catch {
    return fallback;
  }
}

/** State saved in this browser. `ready` is false during server render and hydration. */
export function useStored<T>(key: string, fallback: T) {
  // undefined = server / not yet hydrated, null = nothing saved
  const raw = useSyncExternalStore(subscribe, () => readRaw(key), () => undefined);

  const value = useMemo(() => parse(raw, fallback), [raw, fallback]);

  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      const current = parse(readRaw(key), fallback);
      const v = typeof next === "function" ? (next as (p: T) => T)(current) : next;
      const json = JSON.stringify(v);
      memory.set(key, json);
      try {
        localStorage.setItem(key, json);
      } catch {
        // storage full or blocked: the memory copy keeps this visit working
      }
      window.dispatchEvent(new Event(EVENT));
    },
    [key, fallback],
  );

  return [value, set, raw !== undefined] as const;
}
