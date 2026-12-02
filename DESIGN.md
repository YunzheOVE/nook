---
name: Nook
description: A cozy study timer. The Snow Cabin keeps time as you focus.
colors:
  ink: "#1f2547"
  ink-deep: "#141833"
  ochre: "#e2a145"
  rust: "#b4533a"
  rust-hover: "#9c4430"
  rust-ink: "#fbf4e6"
  paper: "#efe6d2"
  moon: "#9fb0e8"
  on-room: "#fbf6ea"
  on-room-2: "rgb(251 246 234 / 0.78)"
  veil: "rgb(255 255 255 / 0.1)"
  veil-line: "rgb(255 255 255 / 0.24)"
  veil-tint: "rgb(255 255 255 / 0.07)"
  veil-tint-hover: "rgb(255 255 255 / 0.16)"
  sheet: "#f6efdf"
  sheet-ink: "#1f2547"
  sheet-muted: "#565673"
  sheet-line: "#ddd1b6"
typography:
  clock:
    fontFamily: "Alegreya, Georgia, serif"
    fontSize: "40px (44px from 640px)"
    fontWeight: 700
  display:
    fontFamily: "Alegreya, Georgia, serif"
    fontSize: "19px to 26px"
    fontWeight: 700
  body:
    fontFamily: "Alegreya Sans, system-ui, sans-serif"
    fontSize: "13px to 15px"
    fontWeight: 400
  label-strong:
    fontFamily: "Alegreya Sans, system-ui, sans-serif"
    fontSize: "14px to 15px"
    fontWeight: 700
rounded:
  card: "18px"
  bar: "20px"
  sheet: "22px"
  pill: "999px"
components:
  button-primary:
    backgroundColor: "{colors.rust}"
    hoverBackgroundColor: "{colors.rust-hover}"
    textColor: "{colors.rust-ink}"
    rounded: "{rounded.pill}"
    height: "44px"
  button-tint:
    backgroundColor: "{colors.veil-tint}"
    hoverBackgroundColor: "{colors.veil-tint-hover}"
    border: "1px solid {colors.veil-line}"
    rounded: "{rounded.pill}"
  glass:
    backgroundColor: "{colors.veil}"
    backdropFilter: "blur(12px) saturate(1.15)"
    border: "1px solid {colors.veil-line}"
    textColor: "{colors.on-room}"
  sheet:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.sheet-ink}"
    rounded: "{rounded.sheet}"
---

# Design System: Nook (Snow Cabin)

Tokens live in `src/app/nook.css` (`:root` and `@theme inline`); fonts load in `src/app/layout.tsx`. The room is drawn in code (`src/rooms/ink.ts`, `src/rooms/cabin/`). The look was chosen from four style samples (sample 3, the Snow Cabin linocut); the throwaway samples are no longer in the repo.

## Overview

**Creative North Star: "The Room Is the Timer"**

One room, the Snow Cabin, fills the screen as a linocut print: indigo ink and ochre on warm paper, with carved edges and flecks of paper where the ink didn't take. The stove starts a focus at a resting burn, so stoking it always shows (taller flames, sparks, a warm pool across the floor); over a focus it burns down to embers, dusk turns to night, the moon rises and the snow drifts up the sill. A break warms the fire back to its resting burn, glows the lantern low and boils the kettle, so stoking or lighting still shows on a break. Pausing damps the fire and sends up a curl of smoke. The room carries the state first; the clock is the precise backup.

Everything over the room is clear glass: a thin white veil with a light blur, a lit top edge and a soft text shadow. Panels are paper sheets, not glass, because they cover the room rather than float on it. Rust is rationed to the one primary action.

**Key characteristics**
- The scene is the interface: fire, light and night follow the session's progress; breaks rest the room.
- Glass over the room, paper for panels, rust for the single primary action, ochre for focus and highlights.
- Alegreya (serif) for the clock, the room name, card headings and sheet titles; Alegreya Sans for everything else.
- Every control has a fixed slot, so nothing moves when its content changes (the acceptance scripts measure this).

## Colors

- **Ink** (`--ink`) and **Deep Ink** (`--ink-deep`): the print's dark, the page background and the sheet's text.
- **Ochre** (`--ochre`): the focus ring, round dots, the input underline on focus, and warm light in the print.
- **Rust** (`--rust`) with **Rust Ink** (`--rust-ink`) text: the primary timer action only. Hover darkens it to `#9c4430` so the label stays above 4.5:1.
- **Paper** (`--paper`) and **Moon** (`--moon`): the print's light and the night sky.
- **On Room** (`--on-room`, `--on-room-2`): text on glass, strong and secondary, always with `--room-shadow`.
- **Veil** tokens: the glass fill, its border and the tint for controls inside glass. Controls in glass use the `tint` utility, never a second blur.
- **Sheet** tokens: the paper panels (`--sheet`, `--sheet-ink`, `--sheet-muted`, `--sheet-line`).

## Typography

- **Clock:** Alegreya 700, 40px (44px from 640px), tabular figures in a fixed 5.6ch box so it never reflows.
- **Room name:** Alegreya 700, 22px (26px from 640px), top left.
- **Card headings and sheet titles:** Alegreya 700, 19px to 24px.
- **Everything else:** Alegreya Sans 400 to 700, 13px to 15px. Small uppercase labels use 0.12em tracking.

## Layout

- **The room** is a fixed full-viewport canvas with two compositions (desktop and phone). It never reflows for the keyboard: on phones only the timer bar lifts above it.
- **Header:** the room name and sound chip top left; the nav (Tasks, Sounds, Day, Settings, Full screen) top right as a glass pill. On phones the nav shows four labelled icons (Tasks, Sounds, Day, Settings), and the room name may stack on two lines beside it; Rooms stays hidden while the app has one room.
- **Timer bar:** glass, bottom center, up to 760px wide. Clock, intention line and mode menu, then the controls (Restart, −5, the primary action, +5, Skip). On phones the controls take a second row; under 360px the primary action shows its icon only (the label stays for screen readers).
- **Cards (check-in, break, note greeting):** glass, top center, up to 400px wide. They sit below the header (72px from the top) and move up beside it only from 1280px, where they fit between the room name and the nav. Their single column is `minmax(0, 1fr)`, so a long intention (up to 200 characters, clamped to two lines) never pushes the buttons out.
- **Sheets:** paper, from the right at full height and 400px wide on desktop; from the bottom at 90% height on phones. Content scrolls inside by wheel, touch and keys with no native scrollbar chrome (`no-scrollbar`), so the paper never shows a Windows scrollbar track.
- **Object markers:** a 44px button per object (stove, lantern, window) over the room, with a faint ring that brightens on hover, focus or when the pointer is over the object, shrinks on press, and turns solid ochre with a soft glow while the object is on.

## Motion

- The room's values are eased: steady drift passes through, a jump (restart, skip, ±5, a touch, a pause) glides over 1.5s and never overshoots. Moving layers (snow, flames, steam) run at up to 30 fps; a governor lowers resolution and frame rate when a device can't keep up.
- Cards fade and slide in from the top over 500ms. Sheets slide fully in from their edge (right on desktop, bottom on phones) and fade, 200ms in and 160ms out on the strong ease-out, with the backdrop fading alongside, so a closing sheet never lingers. Room changes from a jump (a touch, a restart) glide over 1.5s on a cubic ease-out, so a touch answers on the next frame. Tailwind's `translate-*` and `scale-*` set the standalone `translate` and `scale` properties: transition lists name those, not `transform`.
- While a focus runs, the header and markers fade to 15% after three quiet seconds; any pointer, key or focus brings them back, and they stay visible while a control inside has keyboard focus.
- Calm motion (Settings) freezes the moving layers; the story still moves. `prefers-reduced-motion` cuts transitions to nothing.

## Components

- **Primary action:** rust pill, 44px tall, 8.5rem wide from 640px; "Start", "Pause" or "Resume" with an icon that never shrinks. Presses scale to 0.97.
- **Tint buttons:** −5 / +5 (accessible names "−5 minutes" / "+5 minutes"), Restart, Skip, check-in answers, Dismiss.
- **Sound chip:** glass, fixed width on desktop. Its states are Sound on, Muted, "Tap to resume sound" (ochre ring) and Retry (rust ring). Its accessible name starts with the visible label.
- **Intention line:** a softly bordered field in the bar ("Focus task…") with a Done check; editable at any time, running or not. The tick finishes the task and pulls the next queued one in. When the line is blank but tasks are queued, the slot shows a dashed "Next: <task>" button that brings it up in one tap, so the bar is never blank while tasks exist. The full list opens from the nav's Tasks item.
- **Check-in card:** "How did it go?", the intention, an optional note for the day, and Done / Partly / Not yet. Close or Esc dismisses it. It shares the card with the break ("Break. Leave the desk.") and its suggestion.
- **Note greeting:** "From yesterday" (or a weekday) with the note to tomorrow, shown only at an idle focus with no check-in.
- **Sheets:** Tasks (this focus's intention with Done, the queue to add, reorder, bring up or remove, and what got done today), Sounds (channels, presets, own file or link), Day (today, finished tasks, the week, the note to tomorrow), Settings in three tabs under a segmented control: Timer (durations, rounds), Session (flow switches, fade, Calm motion), Alerts (chime, notification, reset). Each tab fits without scrolling.

## Do's and Don'ts

**Do**
- Let the room carry state first; text is the precise backup.
- Take every color from the tokens in `nook.css`; keep rust for the one primary action.
- Give every control a fixed slot and a 44px target on touch screens.
- Keep text on glass at `--on-room` with the room shadow, and check contrast against the darkest and lightest moments of the room.

**Don't**
- Don't put a second blur inside glass; use `tint`.
- Don't let the clock, the bar or a card change size as content changes.
- Don't place a card where it can sit under the header's controls.
- Don't use gradients or soft vignettes in the print; light is stepped ink with carved edges.
