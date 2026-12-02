// localStorage with a memory copy (PLAN §2.1 "Storage blocked"). A write the browser rejects
// (blocked, or over quota) is kept in memory, and that key then reads from memory, so the
// unsaved newer value always wins over the older one still in storage. After an incomplete
// migration, hold() keeps every write in memory: the next load runs the migration again and
// rewrites nook:* from ws.*, so a live edit written to storage now would be overwritten then.
import type { KV } from "../core/migrate.ts";

export function makeKV(storage: () => Pick<Storage, "getItem" | "setItem">) {
  const memory = new Map<string, string>();
  const unsaved = new Set<string>();
  let blocked = false;
  let held = false;
  const kv: KV = {
    getItem(k) {
      if (unsaved.has(k)) return memory.get(k) ?? null;
      try {
        return storage().getItem(k) ?? memory.get(k) ?? null;
      } catch {
        blocked = true;
        return memory.get(k) ?? null;
      }
    },
    setItem(k, v) {
      memory.set(k, v);
      if (held) {
        unsaved.add(k);
        return;
      }
      try {
        storage().setItem(k, v);
        unsaved.delete(k);
      } catch {
        blocked = true;
        unsaved.add(k); // the memory copy keeps this visit working
      }
    },
  };
  return {
    kv,
    isBlocked: () => blocked,
    /** From now on writes stay in memory for this visit; storage is only read. */
    hold: () => void (held = blocked = true),
  };
}
