import type { RoomSound } from "../types.ts";

export const greenhouseSound: RoomSound = {
  channels: [
    { id: "rain", label: "Rain on the glass", outside: true },
    { id: "wind", label: "Garden breeze", outside: true },
    { id: "crickets", label: "Crickets", outside: true },
    { id: "lofi", label: "Lo-fi music", outside: false },
    { id: "brown", label: "Soft noise", outside: false },
  ],
  presets: [
    { id: "default", label: "Greenhouse rain", levels: { rain: .55, crickets: .2, lofi: .3 } },
    { id: "downpour", label: "Downpour", levels: { rain: .8, brown: .2 } },
    { id: "quiet", label: "Quiet", levels: { brown: .3 } },
  ],
  breakMix: { wind: .3, crickets: .2, lofi: .15 },
  curve: (frame, rest) => ({
    rain: frame.rain ?? 1 - .6 * (frame.night ?? 0),
    wind: rest ? 1 : frame.wind ?? .65,
    crickets: .55 + .45 * (frame.night ?? 0),
  }),
};
