// Snow Cabin room customization model (pure: types, presets, defaults, validator, cache key).
// No browser or store imports so room modules and stores can both import cleanly.

export type ChairStyle = "wingback" | "club" | "nordic";
export type RugStyle = "fringed" | "oval" | "layered";
export type CurtainStyle = "linen" | "sheer" | "off";
export type LeftWallStyle = "shelf-print" | "constellation" | "print-shelf" | "empty";
export type RightWallStyle = "pegs-clock" | "bookcase" | "tapestry" | "empty";
export type DeskStyle = "classic" | "drawer";
export type SillStyle = "plant" | "candle" | "empty";

export const CHAIR_STYLES: readonly ChairStyle[] = ["wingback", "club", "nordic"];
export const RUG_STYLES: readonly RugStyle[] = ["fringed", "oval", "layered"];
export const CURTAIN_STYLES: readonly CurtainStyle[] = ["linen", "sheer", "off"];
export const LEFT_WALL_STYLES: readonly LeftWallStyle[] = ["shelf-print", "constellation", "print-shelf", "empty"];
export const RIGHT_WALL_STYLES: readonly RightWallStyle[] = ["pegs-clock", "bookcase", "tapestry", "empty"];
export const DESK_STYLES: readonly DeskStyle[] = ["classic", "drawer"];
export const SILL_STYLES: readonly SillStyle[] = ["plant", "candle", "empty"];

export type CabinDecor = {
  v: 2;
  chair: ChairStyle;
  rug: RugStyle;
  curtains: CurtainStyle;
  leftWall: LeftWallStyle;
  rightWall: RightWallStyle;
  desk: DeskStyle;
  sill: SillStyle;
  garland: boolean;
  hearthTools: boolean;
};

export type DecorPresetId = "hearth" | "alcove" | "nordic";

export type DecorPreset = {
  id: DecorPresetId;
  label: string;
  decor: Omit<CabinDecor, "v">;
};

export const DECOR_PRESETS: readonly DecorPreset[] = [
  {
    id: "hearth",
    label: "Hearth",
    decor: {
      chair: "wingback",
      rug: "fringed",
      curtains: "linen",
      leftWall: "shelf-print",
      rightWall: "pegs-clock",
      desk: "classic",
      sill: "plant",
      garland: false,
      hearthTools: true,
    },
  },
  {
    id: "alcove",
    label: "Alcove",
    decor: {
      chair: "club",
      rug: "oval",
      curtains: "off",
      leftWall: "constellation",
      rightWall: "bookcase",
      desk: "classic",
      sill: "candle",
      garland: true,
      hearthTools: true,
    },
  },
  {
    id: "nordic",
    label: "Nordic",
    decor: {
      chair: "nordic",
      rug: "layered",
      curtains: "sheer",
      leftWall: "print-shelf",
      rightWall: "tapestry",
      desk: "drawer",
      sill: "empty",
      garland: false,
      hearthTools: false,
    },
  },
];

export const DEFAULT_DECOR: CabinDecor = {
  v: 2,
  ...DECOR_PRESETS[0].decor,
};

const isObj = (x: unknown): x is Record<string, unknown> => typeof x === "object" && x !== null && !Array.isArray(x);
const oneOf = <T extends string>(x: unknown, list: readonly T[], fb: T): T =>
  typeof x === "string" && (list as readonly string[]).includes(x) ? (x as T) : fb;
const bool = (x: unknown, fb: boolean) => (typeof x === "boolean" ? x : fb);

export function normalizeDecor(value: unknown): CabinDecor {
  const s = isObj(value) ? value : {};
  const d = DEFAULT_DECOR;
  return {
    v: 2,
    chair: oneOf(s.chair, CHAIR_STYLES, d.chair),
    rug: oneOf(s.rug, RUG_STYLES, d.rug),
    curtains: oneOf(s.curtains, CURTAIN_STYLES, d.curtains),
    leftWall: oneOf(s.leftWall, LEFT_WALL_STYLES, d.leftWall),
    rightWall: oneOf(s.rightWall, RIGHT_WALL_STYLES, d.rightWall),
    desk: oneOf(s.desk, DESK_STYLES, d.desk),
    sill: oneOf(s.sill, SILL_STYLES, d.sill),
    garland: bool(s.garland, d.garland),
    hearthTools: bool(s.hearthTools, d.hearthTools),
  };
}

export function presetDecor(id: DecorPresetId): CabinDecor {
  const found = DECOR_PRESETS.find((p) => p.id === id) ?? DECOR_PRESETS[0];
  return { v: 2, ...found.decor };
}

export function matchingDecorPreset(decor: CabinDecor): DecorPresetId | null {
  for (const preset of DECOR_PRESETS) {
    const p = preset.decor;
    if (
      decor.chair === p.chair &&
      decor.rug === p.rug &&
      decor.curtains === p.curtains &&
      decor.leftWall === p.leftWall &&
      decor.rightWall === p.rightWall &&
      decor.desk === p.desk &&
      decor.sill === p.sill &&
      decor.garland === p.garland &&
      decor.hearthTools === p.hearthTools
    ) {
      return preset.id;
    }
  }
  return null;
}

/** Deterministic string key so the room's still-layer cache re-prints only when decor changes. */
export function decorCacheKey(d: CabinDecor): string {
  return [
    d.chair,
    d.rug,
    d.curtains,
    d.leftWall,
    d.rightWall,
    d.desk,
    d.sill,
    d.garland ? "1" : "0",
    d.hearthTools ? "1" : "0",
  ].join("|");
}
