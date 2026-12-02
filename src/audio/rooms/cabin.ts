import type { RoomSound } from "../types.ts";

export const cabinSound: RoomSound = {
  channels: [
    { id: "fire", label: "Wood stove", outside: false, object: "stove" },
    { id: "wind", label: "Wind in the pines", outside: true },
    { id: "rain", label: "Rain on the roof", outside: true },
    { id: "lofi", label: "Lo-fi music", outside: false },
    { id: "brown", label: "Soft noise", outside: false },
  ],
  presets: [
    { id: "default", label: "Cabin quiet", levels: { rain: .45, lofi: .3 } },
    { id: "fireside", label: "Fireside", levels: { fire: .55, wind: .25, lofi: .3 } },
    { id: "storm", label: "Storm outside", levels: { fire: .4, rain: .6 } },
    { id: "quiet", label: "Quiet", levels: { brown: .35 } },
  ],
  breakMix: { fire: .55, wind: .12, lofi: .18 },
  curve: (frame, rest) => ({
    fire: .3 + .7 * (frame.stove ?? 1),
    wind: frame.wind ?? 1 - .25 * (frame.night ?? 0),
    rain: rest ? .6 : frame.rain ?? 1 - .6 * (frame.night ?? 0),
  }),
};
