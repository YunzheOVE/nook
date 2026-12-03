"use client";
// Saved Snow Cabin decor (`nook:decor`), persisted alongside the other nook:* keys.
import {
  DEFAULT_DECOR,
  normalizeDecor,
  presetDecor,
  type CabinDecor,
  type DecorPresetId,
} from "@/core/decor";
import { isObj } from "@/core/schema";
import { keyStore, useStore } from "./nook";

const parse = (value: unknown): CabinDecor | null => (isObj(value) && value.v === 2 ? normalizeDecor(value) : null);

export const decorStore = keyStore<CabinDecor>("nook:decor", parse, () => DEFAULT_DECOR);
export const useDecor = () => useStore(decorStore);

export function updateDecor(patch: Partial<Omit<CabinDecor, "v">>) {
  decorStore.set(normalizeDecor({ ...decorStore.get(), ...patch }));
}

export function applyDecorPreset(id: DecorPresetId) {
  decorStore.set(presetDecor(id));
}

export function resetDecor() {
  decorStore.set(DEFAULT_DECOR);
}
