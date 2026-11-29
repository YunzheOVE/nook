# Hybrid room artwork

All nine currently available rooms use image-backed scenes. The artwork lives in
`public/rooms/<id>.webp` and the full scene and gallery still are produced by the same
Canvas renderer. Each code-drawn room is a fallback while its photo loads or if its
load fails. Planned rooms remain in the catalogue until their art and fallback are ready.

| Room | Animated overlays |
| --- | --- |
| Tokyo dusk | Rain, steam, rooftop beacon, rail lights |
| New York loft | Rain, steam, city lights |
| Kyoto temple | Falling leaves, lantern glimmers, steam, rain |
| Icelandic cabin | Aurora glow, stove flicker, steam |
| Alps lodge | Snow, fireplace flicker, village lights, steam |
| Greenhouse | Fireflies, rain, steam |
| Train journey | Passing light streaks, snow, steam |
| Starry observatory | Twinkling stars, steam |
| Deep-sea observatory | Waterborne particles, gentle blue-green glow, steam |

The lamp, day/sunset/night grades, motion preference and room-specific sound hotspots
continue to use the existing controls. All effects are gently animated over still artwork.

## Adding another room

1. Place its optimized 16:9 WebP under `public/rooms/`. Keep the upper middle quiet for
   the timer; put landmarks, lamps, and other interesting details along the sides and bottom.
2. Add a definition in `src/lib/hybrid-scene.ts`: image path, normalized visible-opening polygons
   (trace around foreground objects), lamp shadow ellipses, and optional atmosphere/effect anchors.
3. Set `hybrid` in the room's `src/rooms.ts` definition. Keep the existing `code` fallback and
   move its hotspot rectangles to match the new image.
4. Check all lighting states, weather, the actual hotspot targets, the gallery still, and Calm
   motion. Verify that the important artwork is not obscured by the timer.

Time-of-day grades reuse the same photograph so their framing is pixel-aligned. They are
color grades, not separately rendered daytime and nighttime photographs. Tokyo's train
effect animates lights along the baked-in track; the sleeper train animates passing light
streaks and snow, not the landscape pixels themselves. Likewise the lamp-off layer
approximates shadows and a darkened bulb without requiring a different photograph.
Rain or stars already visible in the underlying art remain visible when an overlay is off.
A future room can use aligned independent art and lighting passes for more physically
realistic relighting. Static grades are cached and effects are drawn at the existing
30 fps cap; Calm motion redraws only when visual settings change.
