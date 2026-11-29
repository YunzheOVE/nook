// Nook's rooms. A room shows in the gallery once it is drawn in src/lib/code-rooms.ts and `code` is set here.
// Spot coordinates are fractions of the room (0 to 1, left to right and top to bottom).
import { levelsOf, type SoundId } from "@/config";
import type { CodeRoomId } from "@/lib/code-rooms";
import type { HybridRoomId } from "@/lib/hybrid-scene";

export type Rect = [x0: number, y0: number, x1: number, y1: number];

/** Something in the picture you can click: the lamp, or an object that switches its sound on and off. */
export type Spot = { id: SoundId | "lamp"; label: string; at: Rect };

export type Category = "Cities" | "Cabins" | "Nature" | "Cozy";
export type Channel = { id: SoundId; label: string };
export type Preset = { name: string; levels: Record<SoundId, number> };

export type Room = {
  id: string;
  name: string;
  category: Category;
  line: string; // a line about the room, under its name in the gallery
  channels: Channel[]; // the sounds this room offers, in the Sounds drawer
  presets: Preset[]; // the first one is the room's default mix
  code?: CodeRoomId; // drawn in src/lib/code-rooms.ts
  hybrid?: HybridRoomId; // image-backed renderer; code remains the loading/error fallback
  spots?: Spot[]; // keep them clear of the clock in the top middle
};

const ch = (id: SoundId, label: string): Channel => ({ id, label });
const p = (name: string, levels: Partial<Record<SoundId, number>>): Preset => ({ name, levels: levelsOf(levels) });
// shared channel sets; rooms can also list their own
const CITY = [ch("rain", "City rain"), ch("cafe", "Street hum"), ch("lofi", "Warm lo-fi"), ch("brown", "Soft noise")];
const COZY = [ch("fire", "Fireplace"), ch("rain", "Rain on the window"), ch("lofi", "Warm lo-fi"), ch("brown", "Soft noise")];
const cityPresets = (place: string) => [p(`${place} night`, { rain: 0.35, cafe: 0.25, lofi: 0.4 }), p("Rainy café", { rain: 0.55, cafe: 0.45, lofi: 0.2 }), p("Quiet", { brown: 0.35 })];
const cozyPresets = [p("Fireside", { fire: 0.55, lofi: 0.3 }), p("Storm outside", { fire: 0.4, rain: 0.6 }), p("Quiet", { brown: 0.35 })];
const outdoorPresets = (first: string) => [p(first, { wind: 0.35, crickets: 0.3, lofi: 0.3 }), p("Rain", { rain: 0.6, wind: 0.2 }), p("Quiet", { wind: 0.25 })];

export const ROOMS: Room[] = [
  {
    id: "tokyo", name: "Tokyo dusk", category: "Cities", line: "City trains and neon come alive", channels: [ch("train", "Distant train"), ...CITY], presets: cityPresets("Tokyo"),
    code: "tokyo",
    hybrid: "tokyo",
    spots: [
      { id: "train", label: "Distant train", at: [0.81, 0.60, 0.95, 0.77] },
      { id: "rain", label: "Rain on the glass", at: [0.8, 0.10, 0.96, 0.31] },
      { id: "cafe", label: "Street hum", at: [0.035, 0.28, 0.16, 0.47] },
      { id: "lofi", label: "Warm lo-fi", at: [0.39, 0.79, 0.64, 0.89] },
      { id: "lamp", label: "Desk lamp", at: [0.10, 0.37, 0.274, 0.82] },
    ],
  },
  {
    id: "newyork", name: "New York loft", category: "Cities", line: "Rain on the glass, a cat on the sill", channels: CITY, presets: cityPresets("New York"),
    code: "newyork",
    hybrid: "newyork",
    spots: [
      { id: "rain", label: "Rain on the glass", at: [0.8, 0.06, 0.95, 0.4] },
      { id: "cafe", label: "Street hum", at: [0.326, 0.52, 0.43, 0.67] },
      { id: "lofi", label: "Warm lo-fi", at: [0.29, 0.8, 0.61, 0.94] },
      { id: "lamp", label: "Desk lamp", at: [0.089, 0.18, 0.324, 0.82] },
    ],
  },
  { id: "seoul", name: "Seoul study", category: "Cities", line: "Sunset fades, river lights glow", channels: CITY, presets: cityPresets("Seoul") },
  { id: "paris", name: "Paris overlook", category: "Cities", line: "The Eiffel Tower sparkles", channels: CITY, presets: cityPresets("Paris") },
  { id: "london", name: "London rooftop", category: "Cities", line: "Rain beads on the glass roof", channels: CITY, presets: cityPresets("London") },
  { id: "amsterdam", name: "Amsterdam attic", category: "Cities", line: "Canal house windows light up", channels: CITY, presets: cityPresets("Canal") },
  { id: "venice", name: "Venice canal", category: "Cities", line: "Street lamps glow on the water", channels: CITY, presets: cityPresets("Venice") },
  { id: "cyberpunk", name: "Cyberpunk alley", category: "Cities", line: "Holograms flicker in the rain", channels: [ch("rain", "Neon rain"), ch("cafe", "City hum"), ch("lofi", "Synth lo-fi"), ch("brown", "Soft noise")], presets: cityPresets("Neon") },

  {
    id: "kyoto", name: "Kyoto temple", category: "Nature", line: "Leaves fall, lanterns glow", channels: [ch("wind", "Garden breeze"), ch("crickets", "Evening insects"), ch("rain", "Rain"), ch("lofi", "Warm lo-fi")], presets: outdoorPresets("Temple garden"),
    code: "kyoto",
    hybrid: "kyoto",
    spots: [
      { id: "rain", label: "Rain in the garden", at: [0.25, 0.12, 0.36, 0.42] },
      { id: "wind", label: "Garden breeze", at: [0.65, 0.1, 0.765, 0.4] },
      { id: "crickets", label: "Evening insects", at: [0.66, 0.52, 0.765, 0.75] },
      { id: "lamp", label: "Paper lamp", at: [0.295, 0.65, 0.352, 0.82] },
    ],
  },
  {
    id: "iceland", name: "Icelandic cabin", category: "Cabins", line: "Northern lights over the snow", channels: [ch("wind", "Arctic wind"), ch("fire", "Wood stove"), ch("lofi", "Warm lo-fi"), ch("brown", "Soft noise")], presets: [p("Aurora night", { wind: 0.35, fire: 0.3, lofi: 0.25 }), p("Blizzard", { wind: 0.6, brown: 0.2 }), p("Quiet", { brown: 0.35 })],
    code: "iceland",
    hybrid: "iceland",
    spots: [
      { id: "wind", label: "Arctic wind", at: [0.18, 0.33, 0.34, 0.67] },
      { id: "fire", label: "Wood stove", at: [0.02, 0.43, 0.135, 0.72] },
      { id: "lamp", label: "Lantern", at: [0.84, 0.37, 0.99, 0.81] },
    ],
  },
  {
    id: "alps", name: "Alps lodge", category: "Cabins", line: "Snow falls, the fire blazes", channels: [...COZY, ch("wind", "Mountain wind")], presets: cozyPresets,
    code: "alps",
    hybrid: "alps",
    spots: [
      { id: "fire", label: "Fireplace", at: [0.02, 0.43, 0.16, 0.71] },
      { id: "wind", label: "Mountain wind", at: [0.66, 0.32, 0.81, 0.67] },
      { id: "rain", label: "Weather outside", at: [0.31, 0.12, 0.39, 0.46] },
      { id: "lamp", label: "Table lamp", at: [0.85, 0.30, 0.98, 0.64] },
    ],
  },
  { id: "fjord", name: "Fjord cottage", category: "Cabins", line: "Boat lights and dawn appear", channels: [ch("wind", "Sea wind"), ch("rain", "Rain"), ch("lofi", "Warm lo-fi"), ch("brown", "Soft noise")], presets: [p("Calm fjord", { wind: 0.3, lofi: 0.3 }), p("Rain", { rain: 0.6, wind: 0.2 }), p("Quiet", { brown: 0.3 })] },
  { id: "desert", name: "Desert yurt", category: "Cabins", line: "Campfire sparks rise", channels: [ch("fire", "Campfire"), ch("wind", "Desert wind"), ch("crickets", "Night insects"), ch("lofi", "Warm lo-fi")], presets: [p("Starry night", { fire: 0.35, wind: 0.2, crickets: 0.3 }), p("Sandstorm", { wind: 0.65 }), p("Quiet", { wind: 0.2 })] },
  { id: "rainforest", name: "Rainforest treehouse", category: "Nature", line: "Mist clears, fireflies appear", channels: [ch("rain", "Forest rain"), ch("crickets", "Night insects"), ch("wind", "Breeze"), ch("lofi", "Warm lo-fi")], presets: [p("Rainforest", { rain: 0.55, crickets: 0.25 }), p("After the rain", { crickets: 0.4, wind: 0.2, lofi: 0.25 }), p("Quiet", { rain: 0.25 })] },
  {
    id: "greenhouse", name: "Greenhouse", category: "Nature", line: "Fireflies gather in the rain", channels: [ch("rain", "Rain on the glass"), ch("crickets", "Crickets"), ch("lofi", "Warm lo-fi"), ch("brown", "Soft noise")], presets: [p("Greenhouse rain", { rain: 0.55, crickets: 0.2, lofi: 0.3 }), p("Downpour", { rain: 0.8, brown: 0.2 }), p("Quiet", { brown: 0.3 })],
    code: "greenhouse",
    hybrid: "greenhouse",
    spots: [
      { id: "rain", label: "Rain on the glass", at: [0.24, 0.06, 0.39, 0.2] },
      { id: "crickets", label: "Crickets", at: [0.85, 0.63, 0.99, 0.94] },
      { id: "lamp", label: "Lantern", at: [0.74, 0.46, 0.84, 0.75] },
    ],
  },
  { id: "amalfi", name: "Amalfi coast", category: "Nature", line: "Cliffside lights fade in", channels: [ch("wind", "Sea breeze"), ch("crickets", "Cicadas"), ch("cafe", "Distant voices"), ch("lofi", "Warm lo-fi")], presets: [p("Sunset terrace", { wind: 0.3, crickets: 0.25, lofi: 0.3 }), p("Evening crowd", { cafe: 0.4, wind: 0.2 }), p("Quiet", { wind: 0.25 })] },
  { id: "santorini", name: "Santorini terrace", category: "Nature", line: "Island lights flicker on", channels: [ch("wind", "Sea breeze"), ch("crickets", "Cicadas"), ch("cafe", "Distant voices"), ch("lofi", "Warm lo-fi")], presets: [p("Island dusk", { wind: 0.35, crickets: 0.2, lofi: 0.3 }), p("Evening crowd", { cafe: 0.4, wind: 0.2 }), p("Quiet", { wind: 0.25 })] },

  {
    id: "train", name: "Train journey", category: "Cabins", line: "Village lights pass in the snow", channels: [ch("train", "Rails"), ch("wind", "Wind outside"), ch("lofi", "Warm lo-fi"), ch("brown", "Soft noise")], presets: [p("Night train", { train: 0.5, wind: 0.15, lofi: 0.3 }), p("Sleeper", { train: 0.4, brown: 0.3 }), p("Quiet", { train: 0.2 })],
    code: "train",
    hybrid: "train",
    spots: [
      { id: "train", label: "Rails", at: [0.17, 0.28, 0.35, 0.63] },
      { id: "wind", label: "Wind outside", at: [0.7, 0.13, 0.83, 0.58] },
      { id: "lamp", label: "Table lamp", at: [0.445, 0.52, 0.56, 0.79] },
    ],
  },
  {
    id: "observatory", name: "Starry observatory", category: "Cozy", line: "The galaxy reveals itself", channels: [ch("wind", "Wind on the dome"), ch("crickets", "Night insects"), ch("lofi", "Warm lo-fi"), ch("brown", "Soft noise")], presets: [p("Clear night", { wind: 0.25, crickets: 0.3, lofi: 0.3 }), p("Windy night", { wind: 0.55, brown: 0.15 }), p("Quiet", { brown: 0.3 })],
    code: "observatory",
    hybrid: "observatory",
    spots: [
      { id: "wind", label: "Wind on the dome", at: [0.67, 0.07, 0.82, 0.3] },
      { id: "lofi", label: "Warm lo-fi", at: [0.35, 0.75, 0.69, 0.9] },
      { id: "lamp", label: "Desk lamp", at: [0.005, 0.29, 0.16, 0.83] },
    ],
  },
  {
    id: "deepsea", name: "Deep-sea observatory", category: "Nature", line: "Glowing ocean life gathers", channels: [ch("brown", "Deep hum"), ch("wind", "Currents"), ch("lofi", "Warm lo-fi")], presets: [p("Deep blue", { brown: 0.45, wind: 0.15, lofi: 0.3 }), p("Quiet", { brown: 0.35 })],
    code: "deepsea",
    hybrid: "deepsea",
    spots: [
      { id: "brown", label: "Deep hum", at: [0.1, 0.09, 0.25, 0.37] },
      { id: "wind", label: "Currents", at: [0.815, 0.07, 0.96, 0.48] },
      { id: "lamp", label: "Desk lamp", at: [0.005, 0.38, 0.19, 0.85] },
    ],
  },
  { id: "space", name: "Space station", category: "Cozy", line: "The Earth turns below", channels: [ch("brown", "Station hum"), ch("wind", "Air vents"), ch("lofi", "Warm lo-fi")], presets: [p("Orbit", { brown: 0.45, lofi: 0.35 }), p("Quiet", { brown: 0.35 })] },
  { id: "wizard", name: "Wizard's library", category: "Cozy", line: "Dust motes and candles spark", channels: COZY, presets: cozyPresets },
  { id: "bookstore", name: "Bookstore corner", category: "Cozy", line: "Shop lamps glow in the rain", channels: [ch("rain", "Rain on the street"), ch("cafe", "Shop murmur"), ch("fire", "Stove"), ch("lofi", "Warm lo-fi")], presets: [p("Rainy bookshop", { rain: 0.5, cafe: 0.25, lofi: 0.3 }), p("By the stove", { fire: 0.45, rain: 0.3 }), p("Quiet", { rain: 0.25 })] },
  { id: "pavilion", name: "Ancient pavilion", category: "Cozy", line: "Lanterns glow, mist gathers", channels: [ch("rain", "Rain on the canal"), ch("wind", "Breeze"), ch("crickets", "Evening insects"), ch("lofi", "Warm lo-fi")], presets: outdoorPresets("Misty canal") },
];

export const CATEGORIES: Category[] = ["Cities", "Cabins", "Nature", "Cozy"];

/** Rooms whose art is in place: the only ones the gallery offers. */
export const AVAILABLE_ROOMS = ROOMS.filter((r) => r.code);
export const DEFAULT_ROOM = "greenhouse";
export const roomById = (id: string): Room =>
  AVAILABLE_ROOMS.find((r) => r.id === id) ?? AVAILABLE_ROOMS.find((r) => r.id === DEFAULT_ROOM)!;
