// Nook's rooms. A room shows in the gallery once its art is in public/rooms/ and `art` is set here.
// Coordinates are fractions of the picture (0 to 1, left to right and top to bottom).
// Prompts for each room's art: docs/room-art.md.
import { levelsOf, type SoundId } from "@/config";

export type Rect = [x0: number, y0: number, x1: number, y1: number];
export type Lamp = [x: number, y: number, radius: number];

export type RoomEffects = {
  windows?: Rect[]; // glass areas for rain and snow
  rain?: boolean; // drops beading and running down the glass
  snow?: "fall" | "streak"; // falling, or streaking sideways past a moving train
  poles?: boolean; // trees flashing past a moving train
  sway?: boolean; // gentle carriage sway
  fireflies?: boolean; // more gather as the session goes on
  stars?: { dome: [cx: number, cy: number, rx: number, ry: number] }; // twinkle, shooting stars, galaxy brightens
  ignite?: Rect[]; // warm bright spots here switch on as the session goes on
  lamps?: Lamp[]; // flickering warm glows
  steam?: [x: number, y: number];
};

export type Category = "Cities" | "Cabins" | "Nature" | "Cozy";
export type Channel = { id: SoundId; label: string };
export type Preset = { name: string; levels: Record<SoundId, number> };

export type Room = {
  id: string;
  name: string;
  category: Category;
  line: string; // what changes as you focus
  channels: Channel[]; // the sounds this room offers, in the Sounds drawer
  presets: Preset[]; // the first one is the room's default mix
  art?: string; // picture in public/rooms/
  effects?: RoomEffects;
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
  { id: "tokyo", name: "Tokyo dusk", category: "Cities", line: "City trains and neon come alive", channels: [ch("train", "Distant train"), ...CITY], presets: cityPresets("Tokyo") },
  { id: "newyork", name: "New York loft", category: "Cities", line: "City rain and traffic blur", channels: CITY, presets: cityPresets("New York") },
  { id: "seoul", name: "Seoul study", category: "Cities", line: "Sunset fades, river lights glow", channels: CITY, presets: cityPresets("Seoul") },
  { id: "paris", name: "Paris overlook", category: "Cities", line: "The Eiffel Tower sparkles", channels: CITY, presets: cityPresets("Paris") },
  { id: "london", name: "London rooftop", category: "Cities", line: "Rain beads on the glass roof", channels: CITY, presets: cityPresets("London") },
  { id: "amsterdam", name: "Amsterdam attic", category: "Cities", line: "Canal house windows light up", channels: CITY, presets: cityPresets("Canal") },
  { id: "venice", name: "Venice canal", category: "Cities", line: "Street lamps glow on the water", channels: CITY, presets: cityPresets("Venice") },
  { id: "cyberpunk", name: "Cyberpunk alley", category: "Cities", line: "Holograms flicker in the rain", channels: [ch("rain", "Neon rain"), ch("cafe", "City hum"), ch("lofi", "Synth lo-fi"), ch("brown", "Soft noise")], presets: cityPresets("Neon") },

  { id: "kyoto", name: "Kyoto temple", category: "Nature", line: "Leaves fall, lanterns glow", channels: [ch("wind", "Garden breeze"), ch("crickets", "Evening insects"), ch("rain", "Rain"), ch("lofi", "Warm lo-fi")], presets: outdoorPresets("Temple garden") },
  { id: "iceland", name: "Icelandic cabin", category: "Cabins", line: "The northern lights grow", channels: [ch("wind", "Arctic wind"), ch("fire", "Wood stove"), ch("lofi", "Warm lo-fi"), ch("brown", "Soft noise")], presets: [p("Aurora night", { wind: 0.35, fire: 0.3, lofi: 0.25 }), p("Blizzard", { wind: 0.6, brown: 0.2 }), p("Quiet", { brown: 0.35 })] },
  { id: "alps", name: "Alps lodge", category: "Cabins", line: "Snow falls, the fire blazes", channels: [...COZY, ch("wind", "Mountain wind")], presets: cozyPresets },
  { id: "fjord", name: "Fjord cottage", category: "Cabins", line: "Boat lights and dawn appear", channels: [ch("wind", "Sea wind"), ch("rain", "Rain"), ch("lofi", "Warm lo-fi"), ch("brown", "Soft noise")], presets: [p("Calm fjord", { wind: 0.3, lofi: 0.3 }), p("Rain", { rain: 0.6, wind: 0.2 }), p("Quiet", { brown: 0.3 })] },
  { id: "desert", name: "Desert yurt", category: "Cabins", line: "Campfire sparks rise", channels: [ch("fire", "Campfire"), ch("wind", "Desert wind"), ch("crickets", "Night insects"), ch("lofi", "Warm lo-fi")], presets: [p("Starry night", { fire: 0.35, wind: 0.2, crickets: 0.3 }), p("Sandstorm", { wind: 0.65 }), p("Quiet", { wind: 0.2 })] },
  { id: "rainforest", name: "Rainforest treehouse", category: "Nature", line: "Mist clears, fireflies appear", channels: [ch("rain", "Forest rain"), ch("crickets", "Night insects"), ch("wind", "Breeze"), ch("lofi", "Warm lo-fi")], presets: [p("Rainforest", { rain: 0.55, crickets: 0.25 }), p("After the rain", { crickets: 0.4, wind: 0.2, lofi: 0.25 }), p("Quiet", { rain: 0.25 })] },
  {
    id: "greenhouse", name: "Greenhouse", category: "Nature", line: "Fireflies gather in the rain", channels: [ch("rain", "Rain on the glass"), ch("crickets", "Crickets"), ch("lofi", "Warm lo-fi"), ch("brown", "Soft noise")], presets: [p("Greenhouse rain", { rain: 0.55, crickets: 0.2, lofi: 0.3 }), p("Downpour", { rain: 0.8, brown: 0.2 }), p("Quiet", { brown: 0.3 })],
    art: "/rooms/greenhouse.webp",
    effects: { windows: [[0.14, 0, 0.89, 0.71]], rain: true, fireflies: true, lamps: [[0.63, 0.66, 0.09]] },
  },
  { id: "amalfi", name: "Amalfi coast", category: "Nature", line: "Cliffside lights fade in", channels: [ch("wind", "Sea breeze"), ch("crickets", "Cicadas"), ch("cafe", "Distant voices"), ch("lofi", "Warm lo-fi")], presets: [p("Sunset terrace", { wind: 0.3, crickets: 0.25, lofi: 0.3 }), p("Evening crowd", { cafe: 0.4, wind: 0.2 }), p("Quiet", { wind: 0.25 })] },
  { id: "santorini", name: "Santorini terrace", category: "Nature", line: "Island lights flicker on", channels: [ch("wind", "Sea breeze"), ch("crickets", "Cicadas"), ch("cafe", "Distant voices"), ch("lofi", "Warm lo-fi")], presets: [p("Island dusk", { wind: 0.35, crickets: 0.2, lofi: 0.3 }), p("Evening crowd", { cafe: 0.4, wind: 0.2 }), p("Quiet", { wind: 0.25 })] },

  {
    id: "train", name: "Train journey", category: "Cabins", line: "Village lights pass in the snow", channels: [ch("train", "Rails"), ch("wind", "Wind outside"), ch("lofi", "Warm lo-fi"), ch("brown", "Soft noise")], presets: [p("Night train", { train: 0.5, wind: 0.15, lofi: 0.3 }), p("Sleeper", { train: 0.4, brown: 0.3 }), p("Quiet", { train: 0.2 })],
    art: "/rooms/train.webp",
    effects: {
      windows: [[0.28, 0.05, 0.71, 0.56], [0, 0.06, 0.12, 0.4], [0.87, 0.06, 1, 0.4]],
      snow: "streak", poles: true, sway: true,
      lamps: [[0.18, 0.13, 0.07], [0.8, 0.13, 0.07], [0.49, 0.42, 0.1]],
      ignite: [[0.28, 0.36, 0.71, 0.56], [0.87, 0.25, 1, 0.4]],
      steam: [0.69, 0.76],
    },
  },
  {
    id: "observatory", name: "Starry observatory", category: "Cozy", line: "The galaxy reveals itself", channels: [ch("wind", "Wind on the dome"), ch("crickets", "Night insects"), ch("lofi", "Warm lo-fi"), ch("brown", "Soft noise")], presets: [p("Clear night", { wind: 0.25, crickets: 0.3, lofi: 0.3 }), p("Windy night", { wind: 0.55, brown: 0.15 }), p("Quiet", { brown: 0.3 })],
    art: "/rooms/observatory.webp",
    effects: { stars: { dome: [0.51, 0.47, 0.32, 0.47] }, lamps: [[0.38, 0.6, 0.1]] },
  },
  { id: "deepsea", name: "Deep-sea observatory", category: "Nature", line: "Glowing ocean life gathers", channels: [ch("brown", "Deep hum"), ch("wind", "Currents"), ch("lofi", "Warm lo-fi")], presets: [p("Deep blue", { brown: 0.45, wind: 0.15, lofi: 0.3 }), p("Quiet", { brown: 0.35 })] },
  { id: "space", name: "Space station", category: "Cozy", line: "The Earth turns below", channels: [ch("brown", "Station hum"), ch("wind", "Air vents"), ch("lofi", "Warm lo-fi")], presets: [p("Orbit", { brown: 0.45, lofi: 0.35 }), p("Quiet", { brown: 0.35 })] },
  { id: "wizard", name: "Wizard's library", category: "Cozy", line: "Dust motes and candles spark", channels: COZY, presets: cozyPresets },
  { id: "bookstore", name: "Bookstore corner", category: "Cozy", line: "Shop lamps glow in the rain", channels: [ch("rain", "Rain on the street"), ch("cafe", "Shop murmur"), ch("fire", "Stove"), ch("lofi", "Warm lo-fi")], presets: [p("Rainy bookshop", { rain: 0.5, cafe: 0.25, lofi: 0.3 }), p("By the stove", { fire: 0.45, rain: 0.3 }), p("Quiet", { rain: 0.25 })] },
  { id: "pavilion", name: "Ancient pavilion", category: "Cozy", line: "Lanterns glow, mist gathers", channels: [ch("rain", "Rain on the canal"), ch("wind", "Breeze"), ch("crickets", "Evening insects"), ch("lofi", "Warm lo-fi")], presets: outdoorPresets("Misty canal") },
];

export const CATEGORIES: Category[] = ["Cities", "Cabins", "Nature", "Cozy"];

/** Rooms whose art is in place: the only ones the gallery offers. */
export const AVAILABLE_ROOMS = ROOMS.filter((r) => r.art);
export const DEFAULT_ROOM = "greenhouse";
export const roomById = (id: string): Room =>
  AVAILABLE_ROOMS.find((r) => r.id === id) ?? AVAILABLE_ROOMS.find((r) => r.id === DEFAULT_ROOM)!;
