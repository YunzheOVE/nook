---
name: Window Seat
description: A cozy study timer. The candle on your desk burns down as you focus.
colors:
  candle-amber: "#ffb45e"
  cta-ink: "#121733"
  lamp-rose: "#e58f6d"
  lamp-off: "#4a3a5c"
  lamp-stem: "#4c3648"
  moon-cream: "#f4e9d8"
  wax: "#f4e9d8"
  wax-shade: "#e3d3bd"
  wall: "#1a2147"
  wall-deep: "#121733"
  frame: "#2b3361"
  sky: "#161c44"
  city: "#10153a"
  city-2: "#1c2350"
  rain: "#aab9e6"
  desk: "#3a2a3a"
  desk-edge: "#4c3648"
  ink: "#f4e9d8"
  ink-soft: "#c9cdea"
  ink-muted: "#a9b0d6"
  panel: "#1f2650"
  line: "#343d70"
  destructive: "#e5675a"
typography:
  display:
    fontFamily: "Young Serif, Georgia, serif"
    fontSize: "clamp(64px, min(11vw, 19vh), 160px)"
    fontWeight: 400
    lineHeight: 1
  brand:
    fontFamily: "Young Serif, Georgia, serif"
    fontSize: "18px"
    fontWeight: 400
  headline:
    fontFamily: "Young Serif, Georgia, serif"
    fontSize: "1.25rem"
    fontWeight: 400
  cta:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "21px"
    fontWeight: 800
  title:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "clamp(17px, 1.6vw, 22px)"
    fontWeight: 600
  label-strong:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 700
  label:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
  caption:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 700
  body:
    fontFamily: "Nunito, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
rounded:
  stub: "3px"
  sill: "4px"
  wax: "8px 8px 2px 2px"
  window: "10px"
  lg: "0.875rem"
  player: "14px"
  pill: "999px"
spacing:
  tools-gap: "4px"
  top-inset: "16px"
  panel: "16px"
  actions-gap: "clamp(10px, 2vw, 20px)"
  edge: "clamp(16px, 3vw, 40px)"
components:
  button-primary:
    backgroundColor: "{colors.candle-amber}"
    textColor: "{colors.cta-ink}"
    typography: "{typography.cta}"
    rounded: "{rounded.pill}"
    padding: "0 32px"
    height: "60px"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.wax}"
    typography: "{typography.label-strong}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "44px"
  button-secondary-hover:
    backgroundColor: "color-mix(in oklab, #f4e9d8 12%, transparent)"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink-soft}"
    typography: "{typography.body}"
    rounded: "{rounded.lg}"
    padding: "0 10px"
    height: "32px"
  button-ghost-hover:
    backgroundColor: "{colors.line}"
    textColor: "{colors.ink}"
  clock:
    textColor: "{colors.moon-cream}"
    typography: "{typography.display}"
  task-line:
    backgroundColor: "transparent"
    textColor: "{colors.moon-cream}"
    typography: "{typography.title}"
    rounded: "{rounded.window}"
    padding: "6px 10px"
  task-line-hover:
    backgroundColor: "color-mix(in oklab, #161c44 70%, transparent)"
  sheet:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
  field-input:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "4px 10px"
    height: "32px"
  player:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.player}"
    width: "min(320px, 70vw)"
---

> **Out of date (2026-11-28):** this describes v1, the flat "Window Seat" room. Nook now paints four rooms on a canvas (`src/lib/scenes.js`) with a shared interface palette in `src/app/theme.css`. Run `/impeccable document` to refresh it.

# Design System: Window Seat

## Overview

**Creative North Star: "The Room Is the Timer"**

Window Seat is a single flat-painted room seen from a desk: an ink-blue wall, a window of rain over a dark city, a plum desk, a cream candle, a lamp in the corner and a row of books. The room carries the state. The candle's height is the time left in a focus session, its flame and its pool of light say a session is running, and the lamp warming plus the rain easing say it is a break. Text (the big clock, the mode line, the task line) sits over the window as the precise backup, never as a card or a panel floating on a background.

Shapes are gouache-flat: every scene object is filled with one solid theme color (the candle wax uses two hard-edged tones, a lit face and a shaded side), with no outline strokes and no soft gradients. Warmth is rationed. During focus the candle amber is the only warm light in the room; on breaks the lamp's rose shade switches on. Controls are few and soft: one amber pill for the main action, two cream-outlined pills beside it, quiet ghost buttons in the top bar, and two right-hand sheets (Sounds, Settings) that open only between sessions.

The whole room is re-colored by three themes (night, dusk, morning) that swap the same set of named tokens. Motion is slow and continuous (rain, a gentle flicker, 1.6s lamp changes), can be stilled in-app with Calm motion, and stops on its own under the system's reduced-motion setting.

**Key Characteristics:**
- The scene is the interface: candle height = time left, flame = running focus, lamp + slower rain = break.
- Flat, single-color shapes, positioned against the viewport so the composition holds from phone to desktop.
- One warm light at a time: amber candle in focus, rose lamp on breaks.
- A rounded serif (Young Serif) for the clock and brand; a rounded sans (Nunito) for everything else.
- Pill controls in candle amber and wax cream; settings live in sheets, hidden while focusing.
- Three themes share one token set; every color is a theme token except the book spines and the error red.

## Colors

A dark, warm-cool palette: deep ink blues and plum for the room, cream for wax, moon and text, and a single amber that is both the candle flame and the primary action. Values in the frontmatter are the default night theme; dusk and morning redefine every token.

### Primary
- **Candle Amber** (`candle-amber`, theme var `--flame` and `--cta`): the flame, the flame's glow and desk pool, the primary pill button, the focus ring (`--ring`), the slider fill and checked switches. It is the only warm light in the room during focus.
- **Deep Ink on Amber** (`cta-ink`): text on the amber pill.

### Secondary
- **Lamp Rose** (`lamp-rose`, `--lamp`): the lamp shade and its light cone on breaks only.
- **Unlit Lamp** (`lamp-off`): the lamp shade during focus; a muted plum that reads as "off".
- **Lamp Stem** (`lamp-stem`): stem and base of the lamp.

### Neutral
- **Moon Cream** (`moon-cream`, `--moon`): the moon in the window, the clock digits, the task line text and caret.
- **Wax** (`wax`) and **Wax Shade** (`wax-shade`): the candle's lit face and shaded side, the melt pool, the burned stubs on the shelf, the secondary pills' text and border, the shelf caption.
- **Ink Wall** (`wall`) and **Deep Wall** (`wall-deep`): the room background (`--background`) and the tint of the soft drop shadows.
- **Window Frame** (`frame`): window frame, transom and sill.
- **Night Sky** (`sky`), **Near City** (`city`), **Far City** (`city-2`): the window scene, back to front.
- **Rain** (`rain`): rain streaks, drawn at 45% opacity.
- **Desk** (`desk`) and **Desk Edge** (`desk-edge`): the desk plane, its 18px front edge, the candle dish and the shelf plank.
- **Ink** (`ink`), **Soft Ink** (`ink-soft`), **Muted Ink** (`ink-muted`): text in the top bar, sheets, mode line and descriptions, from strongest to quietest.
- **Panel** (`panel`) and **Line** (`line`): sheet and music-player surfaces; borders, inputs, slider tracks, hover fills.
- **Error Red** (`destructive`, `#e5675a`): invalid fields. The same in every theme.

### Themes
Each theme is a `[data-theme]` block in `src/app/theme.css` redefining all 23 tokens; shadcn's tokens in `globals.css` point at them (`--primary` = `--cta`, `--card`/`--popover` = `--panel`, `--border`/`--input`/`--secondary`/`--muted`/`--accent` = `--line`, `--muted-foreground` = `--ink-muted`, `--ring` = `--cta`). The theme is applied to `<html>` before first paint.

| Token | Night (default) | Dusk | Morning |
|---|---|---|---|
| wall / wall-deep | #1a2147 / #121733 | #3a2233 / #2a1726 | #eadcc6 / #dccab0 |
| frame | #2b3361 | #5a3344 | #b98a6a |
| sky / city / city-2 | #161c44 / #10153a / #1c2350 | #2b1a35 / #21132b / #34203f | #a9c9df / #8fb2c9 / #9cbdd2 |
| moon / rain | #f4e9d8 / #aab9e6 | #f6e7d2 / #d8b7c8 | #fff8e6 / #ffffff |
| desk / desk-edge | #3a2a3a / #4c3648 | #4a2e22 / #5c3a2a | #b88d68 / #a37a57 |
| lamp / lamp-off / lamp-stem | #e58f6d / #4a3a5c / #4c3648 | #f0a15e / #5e3a4c / #5c3a2a | #d9694f / #c2a48c / #8a6248 |
| flame | #ffb45e | #ffc46b | #f2a541 |
| wax / wax-shade | #f4e9d8 / #e3d3bd | #f6e7d2 / #e6d0b4 | #fffaf0 / #efe2cc |
| ink / ink-soft / ink-muted | #f4e9d8 / #c9cdea / #a9b0d6 | #f6e7d2 / #e6c9c2 / #cfaeaa | #2e2630 / #4a3f4a / #5f5360 |
| cta / cta-ink | #ffb45e / #121733 | #ffc46b / #2a1726 | #2e2630 / #fffaf0 |
| panel / line | #1f2650 / #343d70 | #3f2638 / #5a3a4c | #f5ecdd / #d6c4a8 |

Morning is the one light theme (`color-scheme: light`). Its primary pill is dark ink on cream instead of amber, and text that sits on the room (clock, task line, secondary pills, shelf caption) switches from cream to `--ink` so it stays legible on the pale wall and desk.

### Named Rules
**The One Warm Light Rule.** During focus the candle amber is the only warm color lit in the room; the lamp shade sits at `lamp-off`. The lamp rose turns on only when the mode is a break.

**The Theme Token Rule.** Every room and control color comes from a theme token in `theme.css`. To add a theme, copy one block and fill all 23 tokens; never hardcode a room color in a component. (The book spines and the error red are the two existing constants.)

## Typography

**Display Font:** Young Serif (via `next/font`, weight 400 only), exposed as `--font-young-serif` and Tailwind `font-heading`
**Body Font:** Nunito (via `next/font`, variable), exposed as `--font-nunito` and Tailwind `font-sans`

**Character:** A soft, round-shouldered serif for the few words that matter as objects (the time and the name), paired with a rounded geometric sans that keeps every label friendly and calm.

### Hierarchy
- **Display** (Young Serif 400, `clamp(64px, min(11vw, 19vh), 160px)`, line-height 1): the clock only. Each digit sits in a fixed 0.64em box and the colon in a 0.32em box nudged up 0.06em, so the time never shifts width as it counts.
- **Brand** (Young Serif 400, 18px, 16px under 640px): "Window Seat" in the top-left corner.
- **Headline** (Young Serif, 1.25rem): sheet titles ("Sounds", "Settings").
- **CTA** (Nunito 800, 21px, 18px under 640px): the primary pill label.
- **Title** (Nunito 600, `clamp(17px, 1.6vw, 22px)`): the "What are you working on?" task line.
- **Label** (Nunito 600, 16px): the mode line under the clock ("Focus, 1 of 4", "Short break").
- **Label Strong** (Nunito 700, 15px): secondary pills (Restart, Skip).
- **Caption** (Nunito 700, 14px): the shelf caption ("2 candles today").
- **Body** (Nunito 400–500, 14px): sheet descriptions, field labels, ghost buttons; percentages and minute inputs use tabular numbers.

### Named Rules
**The Serif-for-Objects Rule.** Young Serif is reserved for the clock, the brand and sheet titles. Everything a user reads or clicks is Nunito.

**The Steady Clock Rule.** Clock digits are set in fixed-width boxes; never let the time reflow as it ticks.

## Layout

The room is a fixed, full-viewport stage (`position: fixed; inset: 0`) with every object placed against the viewport rather than in a flow layout, so the diorama keeps its composition at any size. A few custom properties on the app root drive it: the desk top at 66vh (62vh under 640px), the window from 7vh down to 6vh above the desk, and the candle's maximum height `min(15vh, 150px)`.

- **Window:** centered, `clamp(300px, 50vw, 720px)` wide, with a frame border of `clamp(12px, 1.6vw, 22px)` and one transom bar high up (12% from the top) so the clock reads on clear glass. A sill 48px wider than the window sits under it.
- **Clock block:** centered in the window's vertical middle (+1vh), up to `min(92vw, 640px)` wide: clock, then the mode line (14px gap), then the task line (4px gap, max 30ch).
- **Candle:** centered on the desk 7vh below its top edge; its pool of light is centered on the same point.
- **Actions:** centered 22px below the candle base, gap `clamp(10px, 2vw, 20px)`, secondary pills either side of the primary.
- **Lamp** at the desk's left (`clamp(160px, 20vw, 300px)`), **books** at its right (`clamp(110px, 14vw, 220px)`), **shelf** of burned candles hung on the wall above the books, right-aligned with them, 34vh above the desk top, `clamp(150px, 14vw, 220px)` wide. It sits on the right so that the lamp balances the left side and the shelf and books balance the right.
- **Top bar:** brand left, tools right, 16px from the top and `clamp(16px, 3vw, 40px)` from the sides, respecting safe-area insets.
- **Music player:** bottom-right corner, `clamp(12px, 2vw, 24px)` from the edges, `min(320px, 70vw)` wide.
- **Sheets:** slide in from the right, 75% of the width on phones, capped at 24rem from 640px up, with 16px inner padding.

Responsive: under 640px wide the desk rises to 62vh, the lamp (128px), books (96px) and shelf (130px) shrink, the shelf moves down onto the desk at the left (there's no wall beside the window on a phone), the primary pill drops to 54px tall with no minimum width, and the full-screen button is hidden. Under 560px tall the shelf is hidden.

## Elevation & Depth

Depth is mostly painted: the room is built from flat planes stacked back to front (sky, far city, near city, rain, window frame, wall, desk, desk edge, objects), and light is shown as flat translucent shapes rather than shading. Real shadows are few and soft, each tinted with a theme color instead of black.

### Shadow Vocabulary
- **Flame glow** (`box-shadow: 0 0 60px 26px color-mix(in oklab, var(--flame) 32%, transparent)`): the halo around a lit flame. It is the one soft-edged light in the scene.
- **Desk pool** (a flat ellipse filled with `color-mix(in oklab, var(--flame) 18%, transparent)`): the candle's light on the desk, shrinking with the candle.
- **Lamp cone** (a flat lamp-rose trapezoid at 16% opacity): the lamp's light, shown only on breaks.
- **Primary lift** (`box-shadow: 0 6px 18px -6px color-mix(in oklab, var(--wall-deep) 80%, transparent)`): under the amber pill.
- **Player lift** (`box-shadow: 0 10px 30px -10px color-mix(in oklab, var(--wall-deep) 90%, transparent)`): under the music player.
- **Sheet** (Tailwind `shadow-lg`) over a 10% black backdrop with a light backdrop blur.

### Named Rules
**The Painted Light Rule.** Light in the room is a flat translucent shape (pool, cone) or the single flame halo, never a gradient wash or a vignette.

## Shapes

Soft and rounded throughout. Controls are full pills (999px). The window and task line have gently rounded corners (10px), the music player 14px, and shadcn components use a 0.875rem base radius (`--radius`, with sm/md/xl steps derived from it). Scene objects keep small, believable radii: the candle wax is 8px on top and 2px at the base, the dish 6px, the sill 4px, book spines and shelf stubs 3px, and the flame is an egg shape (`50% 50% 45% 45% / 60% 60% 40% 40%`). The lamp shade is a plain trapezoid. Nothing in the scene has an outline stroke; edges come from color changes alone.

## Components

### Buttons
Soft, round and few. One clear primary action at a time.
- **Primary pill:** candle amber fill, deep ink text, Nunito 800 at 21px, 60px tall, at least 200px wide, 32px side padding, soft primary lift. Its label tells the story: "Light the candle" (idle focus), "Start break" (idle break), "Pause" (running), "Resume" (paused). Space toggles it.
- **Hover / Active:** brightness 1.06 on hover; presses down to scale 0.97 (0.15s). Focus shows the global 2px candle-amber outline, offset 3px.
- **Secondary pills (Restart, Skip):** transparent with a 1px wax border at 35%, wax text, Nunito 700 at 15px, 44px tall. Hover fills wax at 12%. Restart is disabled (45% opacity) when the timer is idle. In morning they turn ink-colored.
- **Ghost tool buttons (top bar):** shadcn ghost buttons in soft ink, text plus a 16px lucide icon (Sounds, Settings) or icon-only 36px squares (Full screen, Mute/Unmute with `aria-pressed`). Hover fills with `line`.
- **Outline buttons (sheets):** small shadcn outline buttons for sound presets; a ghost "Reset to defaults" sits at the end of Settings.

### Inputs / Fields
- **Task line:** borderless, transparent, centered text in moon cream (ink in morning), 10px radius, max 30ch, 80 characters. On hover or keyboard focus it gains a sky-tinted fill (70%) and a moon-tinted border (55%), so it reads as editable only when approached. Enter blurs it.
- **Sheet fields (shadcn):** 32px tall, 1px `line` border, 0.875rem radius, transparent fill; focus moves the border to amber with a 3px amber ring at 50%. Invalid fields use the error red border and ring. Minute and round inputs are 80px wide, right-aligned, tabular.
- **Switches:** 32 x 18.4px pills, amber when checked, `line` when unchecked.
- **Sliders:** 4px `line` track with an amber fill and a 12px round thumb; a percentage in muted ink sits right of each label.
- **Theme picker:** an outline toggle group (Night, Dusk, Morning); the chosen one fills with `line`.

### Sheets (Sounds, Settings)
Right-side drawers on the panel color with ink text, a Young Serif title, a muted one-line description, and grouped fields separated by thin `line` rules. They slide in 2.5rem with a fade (200ms) and close from a ghost X in the top-right corner. They are reachable only when the focus-mode controls are visible.

### The Room (signature)
- **Candle:** a cream wax column (two flat tones) on a desk-edge dish. Its height is `candle-max x (0.08 + 0.92 x burn)`, where burn runs from 1 (fresh) to 0 (burned down), animated with a 1s linear transition so it shrinks continuously. On breaks it shows a fresh, full candle.
- **Lit vs unlit:** the flame is lit only while a focus session is running. Unlit, the flame sits at opacity 0 and scale 0.4; lighting grows it to full size over 0.6s and starts a 2.4s flicker (slight stretch and lean from its base). The desk pool fades in with it (0.8s) and is sized by the same burn value (55% to 100%). Pausing puts the flame out but leaves the wax where it burned to.
- **Focus vs break:** on any break the room is "resting": the lamp shade changes from unlit plum to lamp rose and its cone appears at 16%, and the rain fades to 35% opacity and slows from a 0.9s to a 1.8s loop. Each change eases over 1.6s.
- **Rain:** 60 slanted streaks in two copies, sliding diagonally in one seamless linear loop.
- **Shelf:** today's completed focus sessions as small wax stubs (up to 12) on a square-ended 12px plank in `desk-edge` with two flat bracket blocks underneath, captioned "No candles yet today" or "N candles today".
- **Books:** five rounded spines in fixed colors (#6e5aa8, #d98a5b, #3d6b7d, #c4a35a, #8a4f6b), the same in every theme.

### Focus Mode
While a focus session runs, the Sounds, Settings and Full screen buttons fade out (0.5s) and stop taking clicks, and the brand dims to 50%. Mute stays available. Pausing brings everything back.

### Calm Motion and Loading
- **Calm motion** (a Settings switch, off by default) stops the rain and flicker animations. The system reduced-motion setting does the same and also removes the wax, pool and lamp transitions.
- **Loading:** until saved state loads, the clock, mode line, actions, candle and shelf are hidden (opacity 0) and fade in over 0.4s, so a restored session never flashes defaults.

### Music Player
An optional YouTube or Spotify embed in a 14px-rounded panel-colored card in the bottom-right corner, 152px tall, with the player lift.

## Do's and Don'ts

### Do:
- **Do** let the room carry state first: candle height for time left, the flame for a running focus session, the lamp and slower rain for breaks.
- **Do** paint scene objects with one solid theme token each; use a hard two-tone split (as on the wax) when an object needs a lit and a shaded side.
- **Do** take every color from the theme tokens in `src/app/theme.css`, and fill all 23 when adding a theme.
- **Do** keep the amber pill as the single primary action, with secondary actions as wax-outlined pills beside it.
- **Do** keep scene transitions slow and eased (`cubic-bezier(0.16, 1, 0.3, 1)`, 0.6s to 1.6s) and give every looping animation a way to stop (Calm motion and reduced motion).
- **Do** hide settings and sound controls while a focus session runs; leave mute reachable.
- **Do** switch text that sits on the room to `--ink` in the light morning theme.

### Don't:
- **Don't** light the lamp rose during focus; the candle is the only warm light then.
- **Don't** use soft gradients or outline strokes on scene objects; light is a flat translucent shape or the single flame halo.
- **Don't** put the clock on a card or panel; it sits on the window glass.
- **Don't** use Young Serif for labels, buttons or body text.
- **Don't** let the clock change width as it counts.
