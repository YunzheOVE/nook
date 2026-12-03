// The Snow Cabin (owned by the cabin feature, PLAN §6b, M4): over a focus the stove burns down
// to embers, dusk turns to night, the moon rises and the snow drifts climb the sill. A break
// warms the fire, glows the lantern low and boils the kettle. Stove, lantern and window can be
// touched in every mode, and each touch always shows.
import type { RoomDef } from "../types";
import { layers } from "./draw";
import { cabinFocal, cabinLayout } from "./layout";
import { story } from "./story";

export const room: RoomDef | null = {
  id: "cabin",
  name: "Snow Cabin",
  line: "The stove burns down as the snow drifts in",
  layout: cabinLayout,
  story,
  layers,
  objects: [
    { id: "stove", label: "Stove", on: "Stoke the stove", off: "Let the stove die down", anchor: "stove", initial: false },
    { id: "lantern", label: "Lantern", on: "Light the lantern", off: "Put out the lantern", anchor: "lantern", initial: false },
    { id: "window", label: "Window", on: "Open the window", off: "Close the window", anchor: "window", initial: false },
    { id: "pet", label: "Cat", on: "Pet the cat", off: "Let the cat rest", anchor: "pet", initial: false },
  ],
  focal: cabinFocal,
};
