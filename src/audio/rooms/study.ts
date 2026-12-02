import type { RoomSound } from "../types.ts";

export const studySound: RoomSound = {
  channels: [
    { id: "rain", label: "Rain on the roof", outside: true },
    { id: "cafe", label: "Street café", outside: true },
    { id: "train", label: "Distant train", outside: true },
    { id: "lofi", label: "Lo-fi music", outside: false },
    { id: "brown", label: "Soft noise", outside: false },
  ],
  presets: [
    { id: "default", label: "City night", levels: { rain: .35, cafe: .25, lofi: .4 } },
    { id: "cafe", label: "Rainy café", levels: { rain: .55, cafe: .45, lofi: .2 } },
    { id: "quiet", label: "Quiet", levels: { brown: .35 } },
  ],
  breakMix: { rain: .18, cafe: .32, train: .1, lofi: .15 },
  curve: (frame, rest) => ({
    rain: rest ? .65 : frame.rain ?? 1 - .6 * (frame.night ?? 0),
    cafe: rest ? 1 : 1 - .4 * (frame.night ?? 0),
  }),
};
