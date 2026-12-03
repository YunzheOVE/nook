"use client";
// Saved companion choice (`nook:pet`), stored alongside the other nook:* keys.
import { DEFAULT_PET, PET_KINDS, normalizePet, type PetKind } from "@/core/pet";
import { keyStore, useStore } from "./nook";

const parse = (value: unknown): PetKind | null =>
  typeof value === "string" && (PET_KINDS as readonly string[]).includes(value) ? (value as PetKind) : null;

export const petStore = keyStore<PetKind>("nook:pet", parse, () => DEFAULT_PET);
export const usePet = () => useStore(petStore);

export function setPet(kind: PetKind) {
  petStore.set(normalizePet(kind));
}

export function resetPet() {
  petStore.set(DEFAULT_PET);
}
