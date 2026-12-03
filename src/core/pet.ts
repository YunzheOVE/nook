// Companion pets for the room (pure: types, metadata and validator, no browser or store imports).

export type PetKind = "cat" | "dog" | "owl" | "off";

export const PET_KINDS: readonly PetKind[] = ["cat", "dog", "owl", "off"];
export const DEFAULT_PET: PetKind = "cat";

/** Numeric encoding passed to the canvas frame after easing so pet swaps are instant. */
export const PET_INDEX: Record<PetKind, number> = {
  off: 0,
  cat: 1,
  dog: 2,
  owl: 3,
};

export const PET_META: Record<PetKind, { name: string; label: string; on: string; off: string }> = {
  cat: { name: "Cat", label: "Cat", on: "Pet the cat", off: "Let the cat rest" },
  dog: { name: "Dog", label: "Dog", on: "Pet the dog", off: "Let the dog rest" },
  owl: { name: "Owl", label: "Owl", on: "Pet the owl", off: "Let the owl rest" },
  off: { name: "Off", label: "Pet", on: "Pet", off: "Let it rest" },
};

export function normalizePet(value: unknown): PetKind {
  return typeof value === "string" && (PET_KINDS as readonly string[]).includes(value)
    ? (value as PetKind)
    : DEFAULT_PET;
}
