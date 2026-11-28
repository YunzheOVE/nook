// Nook's rooms. A room shows in the gallery once its art is in public/rooms/ and `art` is set here.
// Coordinates are fractions of the picture (0 to 1, left to right and top to bottom).
// Prompts for each room's art: docs/room-art.md.
import type { SoundId } from "@/config";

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

export type Category = "Cities" | "Nature" | "Wonder";

export type Room = {
  id: string;
  name: string;
  category: Category;
  line: string; // what changes as you focus
  sounds: Record<SoundId, number>;
  art?: string; // picture in public/rooms/
  effects?: RoomEffects;
};

const mix = (rain: number, fire: number, cafe: number, brown: number, lofi: number) => ({ rain, fire, cafe, brown, lofi });

export const ROOMS: Room[] = [
  { id: "tokyo", name: "Tokyo dusk", category: "Cities", line: "City trains and neon come alive", sounds: mix(0.1, 0, 0.15, 0, 0.45) },
  { id: "newyork", name: "New York loft", category: "Cities", line: "City rain and traffic blur", sounds: mix(0.55, 0, 0, 0.1, 0.3) },
  { id: "seoul", name: "Seoul study", category: "Cities", line: "Sunset fades, river lights glow", sounds: mix(0, 0, 0.1, 0.1, 0.45) },
  { id: "paris", name: "Paris overlook", category: "Cities", line: "The Eiffel Tower sparkles", sounds: mix(0, 0, 0.25, 0, 0.4) },
  { id: "london", name: "London rooftop", category: "Cities", line: "Rain beads on the glass roof", sounds: mix(0.6, 0, 0, 0.1, 0.25) },
  { id: "amsterdam", name: "Amsterdam attic", category: "Cities", line: "Canal house windows light up", sounds: mix(0.3, 0, 0, 0.1, 0.35) },
  { id: "venice", name: "Venice canal", category: "Cities", line: "Street lamps glow on the water", sounds: mix(0, 0, 0.2, 0.1, 0.35) },
  { id: "cyberpunk", name: "Cyberpunk alley", category: "Cities", line: "Holograms flicker in the rain", sounds: mix(0.5, 0, 0, 0.2, 0.35) },

  { id: "kyoto", name: "Kyoto temple", category: "Nature", line: "Leaves fall, lanterns glow", sounds: mix(0, 0, 0, 0.15, 0.35) },
  { id: "iceland", name: "Icelandic cabin", category: "Nature", line: "The northern lights grow", sounds: mix(0, 0.2, 0, 0.25, 0.3) },
  { id: "alps", name: "Alps lodge", category: "Nature", line: "Snow falls, the fire blazes", sounds: mix(0, 0.6, 0, 0.15, 0.25) },
  { id: "fjord", name: "Fjord cottage", category: "Nature", line: "Boat lights and dawn appear", sounds: mix(0, 0, 0, 0.3, 0.3) },
  { id: "desert", name: "Desert yurt", category: "Nature", line: "Campfire sparks rise", sounds: mix(0, 0.45, 0, 0.2, 0.25) },
  { id: "rainforest", name: "Rainforest treehouse", category: "Nature", line: "Mist clears, fireflies appear", sounds: mix(0.55, 0, 0, 0.1, 0.2) },
  {
    id: "greenhouse", name: "Greenhouse", category: "Nature", line: "Fireflies gather in the rain", sounds: mix(0.6, 0, 0, 0, 0.25),
    art: "/rooms/greenhouse.webp",
    effects: { windows: [[0.14, 0, 0.89, 0.71]], rain: true, fireflies: true, lamps: [[0.63, 0.66, 0.09]] },
  },
  { id: "amalfi", name: "Amalfi coast", category: "Nature", line: "Cliffside lights fade in", sounds: mix(0, 0, 0.1, 0.2, 0.35) },
  { id: "santorini", name: "Santorini terrace", category: "Nature", line: "Island lights flicker on", sounds: mix(0, 0, 0.1, 0.25, 0.3) },

  {
    id: "train", name: "Train journey", category: "Wonder", line: "Village lights pass in the snow", sounds: mix(0, 0, 0, 0.45, 0.3),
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
    id: "observatory", name: "Starry observatory", category: "Wonder", line: "The galaxy reveals itself", sounds: mix(0, 0, 0, 0.3, 0.35),
    art: "/rooms/observatory.webp",
    effects: { stars: { dome: [0.51, 0.47, 0.32, 0.47] }, lamps: [[0.38, 0.6, 0.1]] },
  },
  { id: "deepsea", name: "Deep-sea observatory", category: "Wonder", line: "Glowing ocean life gathers", sounds: mix(0, 0, 0, 0.5, 0.25) },
  { id: "space", name: "Space station", category: "Wonder", line: "The Earth turns below", sounds: mix(0, 0, 0, 0.45, 0.3) },
  { id: "wizard", name: "Wizard's library", category: "Wonder", line: "Dust motes and candles spark", sounds: mix(0, 0.4, 0, 0.1, 0.3) },
  { id: "bookstore", name: "Bookstore corner", category: "Wonder", line: "Shop lamps glow in the rain", sounds: mix(0.45, 0, 0.15, 0, 0.3) },
  { id: "pavilion", name: "Ancient pavilion", category: "Wonder", line: "Lanterns glow, mist gathers", sounds: mix(0.2, 0, 0, 0.15, 0.3) },
];

/** Rooms whose art is in place: the only ones the gallery offers. */
export const AVAILABLE_ROOMS = ROOMS.filter((r) => r.art);
export const DEFAULT_ROOM = "greenhouse";
export const roomById = (id: string): Room =>
  AVAILABLE_ROOMS.find((r) => r.id === id) ?? AVAILABLE_ROOMS.find((r) => r.id === DEFAULT_ROOM)!;
