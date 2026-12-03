// Contracts (PLAN §3, §6b step 0): the shape every room has. Frozen after the contracts step;
// room-core, cabin, greenhouse and study code against it. Room modules are plain data and
// drawing code: they never import from @/store, so the registry can't form an import cycle.
import type { CabinDecor } from "@/core/decor";
import type { RoomId } from "@/core/room-alias";
import type { Session } from "@/core/schema";

export type Orientation = "landscape" | "portrait";

/** A box in layout pixels (CSS px of the canvas). */
export type Box = { x: number; y: number; w: number; h: number };

/** Where things are in one composition: the stove mouth, the window, hit areas. */
export type RoomLayout = {
  orientation: Orientation;
  w: number;
  h: number;
  /** Named points and boxes the code layers and objects line up with (from layout.json or the room module). */
  anchors: Record<string, Box>;
  /** Optional user-chosen room decor passed to still layers. */
  decor?: CabinDecor;
};

/**
 * The room's state at one moment, as named numbers 0..1 (night, stove, snow, candle, rain, lamp…).
 * Each room's story.ts defines its own keys. Pure, shared by the canvas, the desk window and the sound.
 */
export type StoryFrame = Readonly<Record<string, number>>;

/** p = eased focus progress 0..1, rest = eased break 0..1; objects = this room's touchables (lamp on…). */
export type Story<F extends StoryFrame = StoryFrame> = (p: number, rest: number, objects: Readonly<Record<string, boolean>>) => F;

/** Light passes that add up on top of the ambient plates (Blender) or code-drawn glows (code). */
export type LightId = string;

/** A moving or lit part drawn every frame (flame, snow, steam, glow). t = ms since start. */
export type Layer<F extends StoryFrame = StoryFrame> = {
  id: string;
  /** true: drawn once per resize and cached (static ink and paper); false: every frame. */
  still: boolean;
  /** true: stilled by Calm motion and reduced motion (snow, flicker); story-driven change stays. */
  motion: boolean;
  draw(ctx: CanvasRenderingContext2D, frame: F, t: number, layout: RoomLayout): void;
};

/** Something in the room you can touch: stove, lantern, window… */
export type RoomObject = {
  id: string;
  label: string; // "Stove"
  on: string; // "Stoke the stove"
  off: string; // "Let the stove die down"
  /** Name of the anchor in RoomLayout.anchors that is its hit area and marker spot. */
  anchor: string;
  /** Default state for a fresh room. */
  initial: boolean;
};

export type RoomDef<F extends StoryFrame = StoryFrame> = {
  id: RoomId;
  name: string; // "Snow Cabin"
  line: string; // gallery copy: "The stove burns down as the snow drifts in"
  layout(w: number, h: number): RoomLayout;
  story: Story<F>;
  layers: Layer<F>[];
  objects: RoomObject[];
  /** The desk window's view: the part of the layout around the focal point. */
  focal(layout: RoomLayout): Box;
};

/** What the room view needs to draw a frame. */
export type RoomInput = { session: Session; now: number; calm: boolean };
