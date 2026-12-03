# Feature Plan: Customizable Snow Cabin Room

> **Stage 2 (Plan) — Feature Path** (replaces the earlier single-preset redesign plan per owner request to mix-and-match all 3 sample styles).
> Existing stack (Next.js 16, Canvas 2D linocut engine, Web Audio, `localStorage` `nook:*` stores) is unchanged.

## 1. Goal & Problem

The Snow Cabin's default wall and floor look sparse, and the original flat back-view chair looks rigid. Rather than locking into one static look, the owner wants users to **customize the Snow Cabin** by mixing and matching furniture, rugs, curtains, bookshelves, wall art, garland, and hearth details from Samples A, B, and C—plus quick 1-tap presets—while keeping Nook's calm linocut craft and zero mid-focus distraction.

## 2. Scope Cut ("Not in This Feature")

- No drag-and-drop freeform placement, pixel grid editors, or unlockable shop/coins/XP (keeps Nook calm and anti-gamification).
- No changes to the timer, audio engine, sound channels, check-ins, or `ws.*` migration fixtures.
- No changes to `greenhouse` or `study` stub rooms.

## 3. Architecture & Data Model

- **Persisted config (`nook:decor`, `v: 2`)** in `src/core/decor.ts` (pure types, presets, defaults, validator) and `src/store/decor.ts` (`keyStore` + `useDecor` + `updateDecor` + `applyDecorPreset` + `resetDecor`):
  ```ts
  export type ChairStyle = "wingback" | "club" | "nordic";
  export type RugStyle = "fringed" | "oval" | "layered";
  export type CurtainStyle = "linen" | "sheer" | "off";
  export type LeftWallStyle = "shelf-print" | "constellation" | "print-shelf" | "empty";
  export type RightWallStyle = "pegs-clock" | "bookcase" | "tapestry" | "empty";
  export type DeskStyle = "classic" | "drawer";
  export type SillStyle = "plant" | "candle" | "empty";

  export type CabinDecor = {
    v: 2;
    chair: ChairStyle;
    rug: RugStyle;
    curtains: CurtainStyle;
    leftWall: LeftWallStyle;
    rightWall: RightWallStyle;
    desk: DeskStyle;
    sill: SillStyle;
    garland: boolean;     // timber posts, rafters & pine garland along beam
    hearthTools: boolean; // stone hearth slab & brass fire tools beside stove
  };
  ```
- **3 Built-in 1-Tap Presets** matching the approved static samples:
  - **Hearth** *(default — Sample A)*: `wingback`, `fringed`, `linen`, `shelf-print`, `pegs-clock`, `classic`, `plant`, `garland: false`, `hearthTools: true`.
  - **Alcove** *(Sample B)*: `club`, `oval`, `off`, `constellation`, `bookcase`, `classic`, `candle`, `garland: true`, `hearthTools: true`.
  - **Nordic** *(Sample C)*: `nordic`, `layered`, `sheer`, `print-shelf`, `tapestry`, `drawer`, `empty`, `garland: false`, `hearthTools: false`.

- **Zero Per-Frame Performance Cost (Still Cache Key):**
  - Extend `StillCache.get(...)` (`src/rooms/engine/cache.ts`) with an optional `cacheKey` string (derived from `decor` in `mountRoom`).
  - All furniture and wall decor render inside the cached `still: true` `room` layer—printed **once** on resize or when the user changes a decor option—so per-frame draw cost stays at `~0.5 ms` median (`<= 6 ms` budget).
  - Existing dynamic layers (`sky`, `snow`, `sashes`, `pet`, `night`, `moonlight`, `stove`, `lantern`, `pet-warmth`, `grain`) layer seamlessly over every decor combination!
  - Note on **curtains + open window**: Curtains frame the outside edges of the window (`x0 - 44 .. x0 + 26` and `x1 - 26 .. x1 + 44`) and stay clear of the right sash swing and window marker at center cross, and window hit testing continues to work cleanly.

- **Portrait (`390×844`, `360×740`, `320×844`) Adaptation:**
  - Chair, rug, curtains, sill item, desk style, garland, and hearth slab all scale cleanly into portrait geometry while staying strictly above the two-row timer bar (`bar = 150 px`).
  - Narrow side-wall items (`leftWall`, `rightWall`) adapt cleanly to portrait wall width (scaled compactly where space allows, omitting items that would collide with the stove pipe, window, or markers) so all 4 interactive markers (`stove`, `lantern`, `window`, `pet`) remain unobstructed.

## 4. Implemented controls

- Decor opens a compact paper tray in the timer slot. It leaves the room undimmed and previews choices immediately.
- The tray has categories for Presets, Pet, Chair, Rug, Desk, Curtains, Left wall, Right wall, Sill, and Hearth. Hearth is the default preset.
- Tasks, Sounds, Day, and Settings use a taller shared frame with a stable footprint and internal scrolling. Decor shares the paper finish, type scale, and maximum width.

## 5. Files & Ownership

| Area | Files | Change |
| --- | --- | --- |
| Core model | `src/core/decor.ts`, `src/core/decor.test.ts` | Pure `CabinDecor` types, presets, defaults, `normalizeDecor`, `matchingPreset`. |
| Store | `src/store/decor.ts` | Persisted `nook:decor` store + actions (`updateDecor`, `applyDecorPreset`, `resetDecor`). |
| Engine cache | `src/rooms/engine/cache.ts`, `src/rooms/engine/loop.ts`, `src/rooms/types.ts` | Pass `decor` / cache key into `mountRoom` so still layer invalidates only on decor change or resize. |
| Cabin art | `src/rooms/cabin/decor.ts`, `src/rooms/cabin/draw.ts`, `src/rooms/cabin/layout.ts` | Modular linocut renderers for all chairs, rugs, curtains, walls, desks, sills, garland, and hearth (desktop + portrait). |
| Decor tray | `src/ui/panels/decor.tsx`, `src/ui/top-bar.tsx`, `src/ui/panel-store.ts`, `src/rooms/view.tsx` | Presets and individual categories preview changes on the room canvas. |
| Tests & checks | `src/rooms/cabin/layout.test.ts`, `src/core/decor.test.ts`, Playwright desktop & phone visual/perf/a11y checks | Verify all presets, mix-and-match persistence, Calm motion stillness, print/draw budgets, and zero regressions. |
