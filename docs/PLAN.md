# Nook rebuild: plan

1 December 2026. Branch `YunzheOVE/rebuild`. Research: [`docs/RESEARCH.md`](RESEARCH.md). Revised after Codex review round 1. **Approved by the owner** (M0–M11), with the decisions in [§9](#9-decisions-at-the-plan-gate): the Snow Cabin linocut style, and the Snow Cabin as the first finished room.

## Direction (chosen by the owner)

**A + B: The Living Room, with the Desk Companion's ritual built in.** Solo, no backend, no accounts, calm, no game mechanics.

- **The room keeps time.** Fewer, richer rooms. Over a focus session the room moves through a small story: light, a candle or fire, weather, tea. A break visibly relaxes it. Objects you can touch change the scene and the sound together. The clock is the precise backup, not the centrepiece.
- **The ritual around it:** a one-line intention before you start, ±5 minutes while running, a five-second check-in when focus ends, a break that sends you away from the screen, a day page with a note to tomorrow.
- **The desk window:** a small always-on-top window (Document Picture-in-Picture) with the room and the time, for working in another app.

What Nook does today either stays or is named as retired in [§2.4](#24-parity-with-todays-app). Everything left out is in [§8](#8-left-out-on-purpose).

## Style samples

Four live samples. Each runs a 25-minute session at 1 minute per second (or ¼ s), lets you touch two objects and shows the desk window floating over notes. They work at phone width.

| # | Sample | Look | Link |
| --- | --- | --- | --- |
| 1 | Rain Study | Flat gouache on grainy paper; candle burns down, dusk to night, the city sleeps, rain eases. Young Serif + Nunito, the current brand. | https://claude.ai/artifact/QqdcYx8YrphpDRXewcWndy |
| 2 | Greenhouse Morning | Watercolour washes on cool paper; mist lifts, the sun climbs, the tea cools. The only light look. | https://claude.ai/artifact/9owjzkjtr4QGzVnCEjqCbf |
| 3 | Snow Cabin | Two-ink linocut with carved hatching; the stove burns to embers, snow thickens and drifts on the sill. | https://claude.ai/artifact/Fv5ikJTf5yAPx38NyfHxbC |
| 4 | Night Train | Soft clay diorama; hills scroll past, stars come out, the tea empties, the break stops at a station. | https://claude.ai/artifact/LQ84te8vdgfQGf29kCmYEm |

The throwaway sample files have since been removed from the repo. **The owner chose sample 3, the Snow Cabin linocut** (carved lines, flat ink colours, paper grain; Alegreya + Alegreya Sans). It is the look for every room, not only the cabin: each room is its own place within that one style (new-app habit). Rain Study, Greenhouse and Snow Cabin are the three launch rooms, built one at a time: **Snow Cabin first (M4)**, since its sample is the approved one, then Greenhouse (M9), then Rain Study (M10). Samples 1, 2 and 4 now serve only as room ideas, redrawn in linocut.

---

## 1. Stack and why

| Part | Choice | Why |
| --- | --- | --- |
| Framework | **Next.js 16 (App Router) + React 19 + TypeScript**, as today | Already deployed on Vercel. It's the owner's default (new-app, vercel-react-best-practices) and no part of A or B needs anything else. The app is one client page, statically rendered. Keep `cacheComponents` as configured. Read the bundled guides in `node_modules/next/dist/docs/` before code (AGENTS.md). |
| Styling | **Tailwind 4 + shadcn on Base UI**, used properly | Panels, sheets, sliders, switches and chips come from shadcn components styled with tokens. One `theme.css` holds the tokens for the chosen style. The 1,400 lines of hand-written CSS go when the old page is switched off (M11), not before. |
| Room | **Canvas 2D**, layered | Static layers come from the pipeline the art spike settles (M3, §7): Blender (Freestyle lines, flat shading) light passes mixed additively, or the linocut drawn in code, or as a last fallback one painted plate lit in code. The room's code sketch is the fallback if images fail. Code layers on top every frame (flame, weather, steam), capped at 30 fps, paused in hidden tabs, inside the frame and memory budgets of §6. No WebGL, no live 3D. |
| Sound | **Web Audio**, the current engine refactored | The mixing (RMS trim, master curve, fades, seamless loops) is good and tested. It gains time-based mix curves and a limiter for headroom. |
| Desk window | **Document Picture-in-Picture** behind feature detection | Chrome and Edge 116+ ([MDN](https://developer.mozilla.org/docs/Web/API/Document_Picture-in-Picture_API)). Checked in the owner's browser in M1 before it is designed in. Where it's missing, the button explains why and the tab title still counts down. |
| State | **A small store per domain** on `useSyncExternalStore`, with pure reducers | No new library. Pure reducers are easy to test. Only the clock text subscribes to the 4 Hz tick, so the app no longer re-renders four times a second. Stores listen to the `storage` event so two open tabs stay in step. |
| Storage | **localStorage, versioned schema** (`nook:*` keys) with a one-time, resumable migration from `ws.*` (§4.2) | Keeps the owner's settings and history; fixes the shallow-merge bug. |
| Tests | **`node:test`** for pure logic (as today, with an explicit file list); **playwright-cli** scripted click-throughs that save screenshots and assert stable geometry (§2) at each milestone | Logic stays fast to test; reviews get the same screenshots and the same layout checks every time. |
| Fonts | `next/font`: Alegreya (display, clock) + Alegreya Sans (body), the chosen sample's pair | Self-hosted, no layout shift. |

**Rollout:** the new interface is built at `/next` on this branch while `/` keeps serving today's app, unchanged, until M11 switches `/` over. Both read the same origin's storage, so the old page is always there to compare against and to roll back to.

Build order inside the milestones follows new-app: `/impeccable` for context and direction (M1), then shadcn, vercel-react-best-practices and emil-design-eng for motion while building, `/impeccable critique` and `audit` at M8, `polish` and web-design-guidelines in M11.

---

## 2. Screens and states

One page. The room fills the screen; everything else floats over it on clear glass (a thin white veil, light blur, lit top edge, soft text shadow).

**Things stay put.** Rules every milestone checks:

- The timer bar, its buttons and the nav never move when state changes. Every control lives in a reserved slot sized for its widest content, so swapped content (Start ↔ Pause, ±5 ↔ check-in buttons, "Focus" ↔ "Paused") never shifts its neighbours. Long text (the intention, a queued task) truncates with an ellipsis inside its slot.
- Sheets have a fixed size (full height on the right on desktop, 90 % height on phones). Their content scrolls inside with `scrollbar-gutter: stable`, so a long list or a short one doesn't change the sheet or reflow its rows.
- On phones the keyboard never reflows the room: the canvas is sized from the layout viewport, and only the timer bar lifts above the keyboard as one block (from `visualViewport`).
- No glass on glass: only one blurred layer is visible at any spot. Cards inside a sheet and buttons inside the bar use plain tints, and a sheet covers the bar instead of blurring over it.
- **Check:** a playwright script records the bounding boxes of the bar, each control and the nav, then walks every swap (idle → running → paused → check-in → break → long break, sheets open with empty and overflowing content, a 200-character intention, desk window open and closed, phone keyboard open). Boxes must match within 1 px. It runs at every milestone from M1.

**Desktop** (≥ 900 px): nav top right (Rooms, Sounds, Day, Settings), the room name top left. One glass timer bar centred at the foot of the room. Panels are right-side sheets. The desk-window button sits in the timer bar.
**Phone** (< 640 px): the room in a portrait composition (its own layout, not a crop). The timer bar spans the bottom in two rows (clock and intention on top, −5 / Start / +5 below). The nav is four labelled icons at the top. Panels are bottom sheets. No desk window. Between 640 and 900 px the desktop layout applies, with narrower sheets.

### 2.1 The room (main screen)

| State | What shows | Desktop | Phone |
| --- | --- | --- | --- |
| **First run** (no `nook:*` or `ws.*` data) | The default room at its session start. The intention field is focused with the placeholder "Focus task…". One quiet hint chip, "Things in the room can be touched", disappears after the first touch or first session. Clock reads 25:00. | Same | The intention is not auto-focused (no keyboard on arrival); the hint sits above the bar |
| **Idle** (ready to start) | The room at the start of its story. The intention line (with a tick to mark the task done), the clock, the mode line ("Focus · 1 of 4" with round dots, which opens Focus / Short break / Long break), and Start (Space). Restart is disabled; −5/+5 adjust the coming session only (§3). | | |
| **Focus running** | The room keeps time (§3). Nav, room name and status fade to 15 % after 3 s without input (the fade setting). Pointer movement, any key, Tab focus or a tap on an empty part of the room brings them back. Mute stays. The intention is read-only. The tab title counts down. | | The nav fades; the bar stays |
| **Paused** | The room holds its place in the story. The candle or flame goes out with a wisp, weather keeps moving softly, and the clock shows "Paused". Resume, Restart and ±5 work. | | |
| **Last minute of focus** | Sound settles (§3), and the room reaches its "end" look. No pop-up. | | |
| **Check-in** (focus just ended) | A small glass card at the top: "How did it go?" Done / Partly / Not yet, an optional one-line note, and a close button (Esc). It never blocks anything: the break card and the break timer run beside it. It goes away when answered, closed, after 60 s, or when the break ends, whichever comes first. An unanswered check-in stays "no answer" and is never carried into the next focus. | | Full-width card at the top; the break card stays visible above the bar |
| **Break running** | The room relaxes (lamp on, window open, kettle on: per room). A break card: "Break. Leave the desk." plus one suggestion from a rotating list (water, stretch, look at something far away, open a real window) and "Back to the desk in 4:12". Controls stay where they were. The room's break sound plays (unless paused for breaks). | | |
| **Break ending** | Soft cue 30 s before the end (the sound brightens), then the chime. With auto-start focus off, the bar shows "Start focus". | | |
| **Long break** | Same as a break with a longer list of suggestions ("take a walk"). The round dots reset. | | |
| **Skip / restart** | Skip moves on with no credit; Restart returns to the session start, and the room eases back over 2 s (it never snaps). | | |
| **Muted** | The status chip shows Muted. Nothing else changes. | | |
| **Sound locked** (before any click, or after a reload) | Browsers won't play sound until you click. The sound chip shows "Tap to resume sound"; the timer keeps running and the room keeps its visual cues. | | |
| **Sound failed** (a recording won't decode, or a link won't embed) | That channel shows "Couldn't load" with Retry; the rest of the mix plays. If Web Audio fails entirely, the timer runs silent, the end is shown by the room and a notification, and the chip offers Retry. | | |
| **Art loading / failed** | The room's code sketch in its palette, so code layers still run. No spinner. | | |
| **Storage blocked** | A one-line notice in Settings: "This browser isn't saving Nook's data; it lasts until you close the tab." | | |
| **Reduced motion / Calm motion** | Weather, flicker and steam are still. The story still changes (light, candle height), because that is state, not motion. | | |

**Moving from one session to the next.** After focus, the intention stays when the check-in says Partly, Not yet or nothing. Done (or the tick in the idle bar) moves it to today's finished tasks, and the first queued task moves up into the intention line. A manual Start uses whatever the line holds. An auto-started focus uses the same rule and can start with an empty line; its record then shows "no intention".

**Touchable objects.** Each object (lamp, window, stove…) has a faint marker that is always visible on touch screens and while the controls are shown on desktop; hovering brightens it and shows its label. Every object also has a keyboard chip in the tab order. A tap on an object toggles it; a tap anywhere else in the room only brings back faded controls.

### 2.2 Desk window (desktop only)

| State | What shows |
| --- | --- |
| **Supported, closed** | A "Desk window" button (picture-in-picture icon) in the timer bar. |
| **Opening** | Only from a click: the button itself, or Start when "Open the desk window when I press Start" is on. Auto-started sessions never open it, because the browser needs a fresh click. |
| **Open, focus** | A 320 × 200 window: the room around its focal point (candle, stove…), the clock, the intention (one line, truncated), Pause and ±5. Clear-glass bar at the bottom. The window draws its own small canvas from the same `story()` frame (a still of the static layers cut once on open, plus the code layers), rather than copying the main tab's canvas, which stops when the tab is hidden. |
| **Open, break** | The relaxed room; the bar reads "Break · leave the desk" and the time left. |
| **Open, check-in** | The three check-in buttons take the ±5 slot (same size) until answered or gone. |
| **Open, paused** | "Paused" in place of the mode; the room holds. |
| **Animation stalled** (its frames stop) | A watchdog swaps in the still vignette; the clock keeps counting from `endsAt` on a 1 s timer. |
| **Closed by the user** | The main tab carries on; the button is available again, and reopening works. |
| **Unsupported** (Safari, Firefox before support, phones) | The button is disabled with a tooltip: "Your browser can't keep a window on top. The tab title shows the time." |
| **Error** (the browser refused the window) | A toast: "Couldn't open the desk window. Try the button again." The tab-title countdown carries on. |

### 2.3 Panels

All panels follow the phone-settings-sheet habit: a title with a close button, the most-used control on top, pill chips for quick choices (the active one filled), one row per item (icon tile, name and toggle, slider with the value right-aligned below), grouped rows, and a thin divider before footer options. They float over the room and never push the timer bar.

| Panel | Content | States |
| --- | --- | --- |
| **Rooms** (from M9, when there are two rooms) | The rooms as large painted cards, each with its one-line story ("The candle burns down as the city sleeps"). Picking one brings its sound mix along. | Active room marked; picking during a running focus asks "Switch rooms? The session keeps going." The room cross-fades over 1.5 s. |
| **Sounds** | Master volume on top. Room presets as chips. The room's channels as rows (toggle and slider). Music track picker. Your own audio file (this visit). YouTube or Spotify link. "Pause sounds on breaks". Sound plays while the panel is open, so you can tune it. | Default mix; custom mix ("Your mix"); a channel that couldn't load (Retry); file loaded / removed / unplayable ("That file can't be played here"); link valid / invalid / won't embed. |
| **Day** | **Today:** total focus time, sessions as a strip of cards (time, intention, outcome mark, minutes), finished tasks. **This week:** the compact summary Nook has today (7-day bars, day streak as a plain fact, tasks finished this week). **Note to tomorrow:** one text field. | Empty today ("No sessions yet today. Your first one will show up here."); some sessions; an unanswered check-in shown as "no answer"; a note written (editing it the same day replaces it). Past days appear only as bars in the week summary; they don't open. |
| **Settings** | Timer: focus / short / long minutes (steppers), rounds before a long break. Flow: auto-start breaks, auto-start focus, check-in on/off, break suggestions on/off, fade controls while focusing. Desk window: open it when I press Start. End of session: chime choice and Test, notification. Comfort: calm motion. Footer: reset settings (two-step confirm, in the panel), as today. | Notification permission denied ("Notifications are blocked in your browser settings"); storage blocked notice; reset confirm. |
| **Task queue** | Drops down from the intention line: up to 20 next tasks; pick one, remove one, add one. Picking one puts the current intention back at the top of the queue. | Empty ("Add what's next"); full ("The list is full"); long names truncate. |

**Note greeting.** On the first later local day you open Nook, the latest undismissed note shows as a card over the room ("From yesterday: …", or the weekday if older) with Dismiss. It shows on every open until dismissed, whether you skipped days or reloaded. If the date changes while Nook is open, it appears at the next idle moment, never during a focus.

### 2.4 Parity with today's app

| Today | In the rebuild |
| --- | --- |
| Focus / Short / Long tabs | The mode line opens the same three choices (M1). |
| Start, pause, resume, restart, skip; auto-start toggles; Space, M, F; tab-title countdown; chime with Test; notification; live region | M1. |
| Task pill with a tick, queue of 20, read-only during focus, finished tasks logged | Intention line with the tick, the same queue, the Done check-in (M2). |
| `?room=` links | Kept. One alias map turns old ids into new rooms for both saved settings and links (tokyo, newyork → study; greenhouse, kyoto, deepsea → greenhouse; alps, iceland, train, observatory → cabin). Until a room exists, its alias falls back to the Snow Cabin, the first room built. Unknown ids are ignored (map in M0, routed in M4, rooms added in M9 and M10). |
| Lamp switch and room hotspots | Touchable objects with visible markers (M4). |
| Sound mixer, presets, own file, music link, pause on breaks, mute from the status chip | M5. |
| Stats (today, streak, 7-day chart, tasks this week; 60 days kept) | Day page, same data and window (M7). |
| Settings, reset to defaults | M8. |
| **Retired** | Nine photo rooms and the 14 "coming" rooms; the gallery category filter and the desktop room dropdown (three rooms fit one panel); "time outside" (the session drives the light); "Today's focus" in Settings (it's on the Day page); the "N sessions today" pill on the main screen (on the Day page). |

---

## 3. How a room keeps time

A room is data plus a small drawing module:

```ts
type RoomDef = {
  id: "study" | "greenhouse" | "cabin";
  name: string; line: string;                          // gallery copy
  layout(w: number, h: number): RoomLayout;            // landscape and portrait compositions
  plate: CodePlate;                                     // the room's code sketch: fallback if images fail
  art?: { ambient: { day: Img; night: Img };            // per orientation, from the pipeline M3 settles
          lights: Record<LightId, Img>;                 // one additive pass per light: candle, lamp, window, stove…
          layout: RoomLayout };                         // exported from Blender so code layers line up
  story(p: number, rest: number): StoryFrame;           // pure: p = focus progress 0..1, rest = eased break 0..1
  layers: Layer[];                                       // candle, weather, steam, glows: draw(ctx, frame, t)
  objects: RoomObject[];                                 // touchable: id, label, hit area, on/off copy, sound link
  channels: Channel[]; presets: Preset[];               // sound, as today
  focal(layout): { x: number; y: number; w: number };   // desk-window view
};
```

- `story()` is a **pure function** returning numbers such as `{ night: 0.7, candle: 0.3, rain: 0.4, steam: 0, lamp: 0 }`. It is unit-tested and shared by the canvas, the desk window and the sound.
- **p is shown eased** (about 1.5 s), so a restart, a skip or ±5 glides instead of jumping. The day and night ambient layers cross-fade by `story.night`. Each light pass is added on top at its story strength (the candle shrinking, the lamp on for the break, daylight through the window), so any combination of lights needs no extra image. (With the fallback pipeline the same numbers drive code-drawn darkening and glows over one plate.)
- **Sound follows the same frame**: channel gains get a gentle curve over the session (for example rain 1.0 → 0.4). In the last minute the mix settles to about 70 %. On breaks it switches to the room's break mix. Opening the window raises "outside" channels by about 6 dB. The curves are written so the summed gain with every channel at full and the boost on stays at or below the master level, and a limiter on the master bus at −1 dBFS catches the rest.
- **±5 changes this session's length, never the settings.** The rules, the same for every mode:
  - +5 is disabled when the session's total length would pass the mode's limit (focus 120, short break 30, long break 60 minutes, the same limits as Settings).
  - −5 never ends a session. It takes off 5 minutes, but leaves at least 1 minute remaining; when 1 minute or less remains it is disabled.
  - Running and paused sessions follow the same rules (paused works on the remaining time). Idle adjusts the coming session within the same limits.
  - p is recomputed, so the story stretches or tightens, eased.
  - Credit is the time actually focused (`focusedMs`). There is no "finish early" button; skip still gives no credit, as today. Early-finish credit is deferred (§8).

---

## 4. Data model and migration

### 4.1 Saved data (localStorage, one key per area, each with `v: 2`)

```ts
type Mode = "focus" | "short" | "long";
type Outcome = "done" | "part" | "not" | null;

// nook:meta  (written last by the migration; its presence means every other key is complete)
type Meta = { v: 2; migratedAt: number; from: "ws" | "fresh" };

// nook:settings
type Settings = { v: 2;
  minutes: Record<Mode, number>; roundsBeforeLongBreak: number;
  autoStartBreaks: boolean; autoStartFocus: boolean; fadeWhileFocusing: boolean;
  checkIn: boolean; breakSuggestions: boolean; deskWindowOnStart: boolean;
  chime: "wind" | "bell" | "bowl" | "off"; notifications: boolean; calmMotion: boolean;
  room: RoomId; };                                   // default "cabin"

// nook:sounds  (as today, kept per sound id so a room switch doesn't lose levels)
type Sounds = { v: 2; master: number; levels: Record<SoundId, number>; off: SoundId[];
  pauseOnBreak: boolean; custom: number; musicTrack: MusicTrackId; musicLink: string; };

// nook:session  (the running timer; end timestamp, never a counter)
type Session = { v: 2; id: string;                                // new id per session; the next one is derived from it
  mode: Mode; status: "idle" | "running" | "paused";
  endsAt: number | null; remaining: number; plannedMs: number;   // running: remaining = endsAt − now; plannedMs changes with ±5
  startedAt: number | null; focusedMs: number;                    // time actually focused, pauses excluded
  estimated: boolean;                                             // true for a session carried over from ws.timer
  creditMs: number | null;                                        // carried over: the credit the old app would give; null = focusedMs
  round: number; intention: string;
  checkIn: { recordId: string; until: number } | null; };         // cleared when answered, closed, expired or at break end

// nook:days  (history; same 60-day window as today)
type SessionRecord = { id: string;                                // = the session id, so a record is written once
  start: number; end: number; minutes: number; estimated: boolean;
  intention: string; outcome: Outcome; note?: string; room: RoomId; };
type Day = { minutes: number; sessions: number; records: SessionRecord[]; done: string[] }; // done = finished tasks
type Days = { v: 2; byDay: Record<string /* local YYYY-MM-DD */, Day> };

// nook:queue      string[] (max 20); the queue store owns it, the intention lives in the session
// nook:note       { v: 2; text: string; writtenOn: string /* local date */; dismissed: boolean }
// nook:objects    { v: 2; byRoom: Record<RoomId, Record<string, boolean>> }  (lamp on, window open…)
```

The room story itself is not saved. It is computed from `session` on every frame, so a reload lands exactly where the room was.

**Completing a session (pure `complete(session, now)`, in M0, before any check-in UI):**

- A running session whose `endsAt` has passed completes with `end = endsAt`, not the time the page noticed. That covers sleep, a reload long after the end, and a tab that was closed.
- A paused session never completes.
- The record's id is the session id, and adding a record whose id already exists does nothing. A reload, or two tabs both noticing the end, therefore write one record.
- The next session is derived deterministically from the completed one (its id comes from the previous id), so two tabs that both advance write identical state; the `storage` event brings the other tab in line. It never depends on the exact moment a tab noticed the end: noticed within 2 minutes (hidden tabs can be throttled to about once a minute), an auto-started follow-up starts at the completed session's `endsAt`; noticed later (sleep, a closed tab), the follow-up waits idle, so no break or focus runs, or is credited, while nobody is there.
- Tabs complete the **stored** session, never their own copy (`settle()` in `settle.ts`: read, complete, write, in one synchronous step). The first tab to write the follow-up wins; a later tab finds that follow-up and adopts it, so even two tabs on either side of the grace window end with one state and one record.
- Every control (pause, ±5, skip, restart, a mode pick) on an expired running session first completes it (`control()` in `complete.ts`), then acts on the next session. On their own the pure controls leave an expired session unchanged, so a late pause can't trap it at zero and a late +5 can't revive it.
- A session that crosses midnight counts toward the local day it started.

### 4.2 Migration from `ws.*` (runs on load, before first render, until it completes)

1. If `nook:meta` exists, stop: migration is done.
2. Otherwise, read each `ws.*` key inside try/catch and validate each field (type and range). Anything invalid falls back to its default; a bad key never blocks the rest. With no `ws.*` data at all, the defaults are written (`from: "fresh"`).
3. Write every `nook:*` key, **overwriting any found** (without `nook:meta` they can only be from an interrupted run), read each one back and compare. Only when all match, write `nook:meta`. Any failure leaves `nook:meta` absent, so the next load starts again from `ws.*`. If writes keep failing, the app runs in the storage-blocked state.
4. **`ws.*` is never modified or removed** in this plan. Production upgrades in place on the same origin (M11), so the old build, if rolled back, finds its data intact. Removing the old keys is left for a later release, after the owner confirms.

| Old key | New | Notes |
| --- | --- | --- |
| `ws.settings.minutes`, `roundsBeforeLongBreak`, `autoStartBreaks`, `autoStartFocus`, `chimeSound`, `notifications`, `calmMotion` | `nook:settings`, same meaning | Clamped to the same limits as today. |
| `ws.settings.autoFade` | `fadeWhileFocusing` | |
| `ws.settings.scene` | `room` | Through the alias map in §2.4; unknown → `cabin`. The alias target is saved even before that room is built; the app shows the fallback until it is. |
| `ws.settings.sky` | dropped | The session drives the light now. |
| `ws.sounds.*` | `nook:sounds` | Missing sound ids filled with 0 (fixes today's shallow merge). Invalid `musicTrack` → default. |
| `ws.timer` | `nook:session` | `mode`, `status`, `round` kept. Running: `endsAt` kept and remaining always computed as `endsAt − now`; paused: `remaining` kept. The countdown is kept even when the setting changed since it started. A new id; `estimated: true`. **Limits:** the old app saved no start time and no pauses, so `plannedMs` is the larger of the focus length in settings and the time left, and `startedAt` is estimated as `endsAt − plannedMs` (paused: `now −` the time already run). The carried-over focus is credited the way the old app would have, the configured focus length, kept in `creditMs` apart from the countdown (a ±5 on it drops the estimate and credits the time actually run), and its Day card marks the start time as approximate. `candles` dropped (already in the log). |
| `ws.log.days[day]` | `nook:days.byDay[day].minutes / sessions` | `records` start empty for old days; the Day page shows "Details start from <date>". |
| `ws.log.tasks` (done) | `byDay[task.day].done` | Not-done tasks join the queue (deduplicated, max 20). |
| `ws.task` | `session.intention` | |
| `ws.queue` | `nook:queue` | |
| `ws.lamp` | `nook:objects.byRoom[room].lamp` | |

**Tests:**
- Fixtures copied from the current app: a fresh install, a heavy user, a running session, a paused session, an expired running session, a corrupt key, a storage-blocked browser. Each maps to the expected `nook:*` output.
- A write that throws after each step in turn, then a retry, ends with the same output as a clean run.
- Mixed keys (some `nook:*`, no `nook:meta`) are overwritten from `ws.*`.
- A failed `nook:meta` write means the next load migrates again.
- A second run after success changes nothing.
- `ws.*` is byte-for-byte unchanged after every case.

---

## 5. Code layout

```
src/
  core/            pure, tested: timer.ts (±5, pause, rounds), complete.ts, day-log.ts, note.ts, check-in.ts, migrate.ts, schema.ts, room-alias.ts
  store/           stores on useSyncExternalStore + persistence (one module per key, storage-event sync)
  rooms/           room defs: cabin/, greenhouse/, study/ (layout, story, layers, objects, channels); engine.ts (layers, cache, 30 fps loop, budgets)
  audio/           engine.ts (from lib/audio.ts), mix.ts (from audio-mix.ts), curves.ts (story → gains), limiter
  desk-window/     open/close, its own small canvas, watchdog and still fallback
  ui/              timer-bar, check-in, break-card, nav, panels/{rooms,sounds,day,settings}, task-queue
  app/             two root layouts in route groups, so each page keeps its own fonts and CSS: (old)/layout.tsx + page.tsx (today's app until M11), (rebuild)/next/{layout.tsx, page.tsx, next.css} (the rebuild until M11)
art/rooms/         Blender scenes (.blend) and render.py, which writes public/rooms/<id>/{landscape,portrait}/*.webp + layout.json
```

**Removed in M0** (nothing uses them today): `fire.mp3`, `wind.mp3`, the Next starter SVGs.
**Removed in M11**, once the new page has passed parity (§2.4): `timer-app.tsx` and the old components, `code-rooms.ts`, `code-scene.ts`, `hybrid-scene.ts`, the old photo rooms in `public/rooms/`, `ui.css`, `panels.css`.

---

## 6. Milestones

Each milestone is one reviewable change: green typecheck, lint, tests and build, a click-through on desktop (1440 × 900) and phone (390 × 844) with screenshots saved to `docs/screenshots/<milestone>/`, and from M1 the geometry check of §2. "Acceptance" is what that click-through must show. Until M11 the new work lives at `/next`; `/` stays today's app and gets a smoke test at every milestone that touches it (start, pause, finish a 1-minute session, open each panel). **Owner rule (from M0's review):** a browser acceptance test runs only for milestones that change what you see, as a script that prints pass or fail; logic-only changes rely on unit tests and the Codex check.

**Performance budgets** (measured from M4 on, re-measured in M9, M10, M11), on the owner's desktop with a sheet and the desk window open, and on a phone proxy (Chrome at 390 × 844, DPR 3, 4× CPU throttle) plus one check on the owner's phone:
- Canvas draw time per frame: median ≤ 6 ms, 95th percentile ≤ 12 ms.
- Memory: decoded room images ≤ 40 MB, and the whole tab ≤ 200 MB in Chrome's task manager.
- When the budget is missed for 5 s, the engine lowers the backing resolution in steps (DPR 2 → 1.5 → 1), then drops to 15 fps, then shows a still frame that updates the story every few seconds. Only the current room and orientation are decoded; the previous room's images are released on a switch.

### M0 · Foundations (no visible change)
The pure core under the old UI: timer with the ±5 rules, `complete()`, schema, migration, room alias map. Fix `tsc` (run `next typegen` first) and make the test script list its files. Remove only the unused assets listed in §5.
- **Tests:**
  - `timer`: start, pause, rounds, long break, skip without credit, `focusedMs` excludes pauses, catching up after sleep. A late −5 in every mode, running and paused, with 6 min, 3 min, 61 s and 50 s left. +5 at each mode's ceiling. ±5 while idle.
  - `complete`: expired at load, paused never completes, a reload after completion, two tabs completing the same session, a session across midnight.
  - `migrate`: everything in §4.2.
  - `room-alias`: every old id.
- **Acceptance:** after loading once with the owner's real `ws.*` data copied into a test profile, `nook:*` and `nook:meta` hold the expected values, `ws.*` is unchanged, and the old app passes its smoke test against that same profile.
- **How:** `node scripts/m0-acceptance.mjs <fixture or export.json> [--finish]` seeds a fresh browser profile, opens `/next` once (which runs the migration), compares every `nook:*` key in full with the values written by hand in `src/core/fixtures.ts` (for a real export, which has no hand-written values, it checks that the countdown, intention and history carried over unchanged) and `ws.*` byte for byte, then smoke-tests `/`. It runs the Playwright CLI without a shell. The script header has the console line that exports real `ws.*` data. `/next` shows only a migration status line until M1.

### M1 · Timer shell
At `/next`, on a flat placeholder room that darkens with `p`: the glass timer bar (clock, mode line with the mode menu and round dots, −5 / Start / +5, Restart, Skip), nav, fade on idle, keyboard (Space, M, F), tab title, chime scheduled on the audio clock, notifications, live-region announcements. Sessions complete through `complete()` and are written to `nook:days` (no Day UI yet). `/impeccable` first for context and direction.
**Desk-window check (half a day, throwaway page):** in the owner's browser, open a Document PiP window from a click on Start, hide and mute the main tab, run a 30-minute timer. Record:
- whether the window's own canvas keeps animating;
- how often a hidden, silent tab updates it, and whether the end notification is late;
- that closing and reopening the window works.

M6 is designed on what this finds, and the results go into this file.

**Status (M1):** the check page is built at `/next/pip-check`: Start opens the window from the click, runs the timer, samples once a minute (the window's own frames, the main tab's timer ticks and their longest gap, hidden or not), counts closes and reopens, and reports how late the end notification was, as JSON with a Copy button. **It needs the owner's browser for 30 minutes**; the results go here before M6.
- **Tests:** round and break selection; mode switching from the menu; the tab-title format.
- **Acceptance:** start a 1-minute focus; ±5 changes the clock per §3 and the geometry check passes; at the end the chime plays on time and one record is written, even after reloading at the end or with a second tab open; reload mid-focus and the clock is right. Phone: two-row bar, nothing overlaps.

### M2 · The ritual
Intention line with the tick, the task queue, the check-in card, the break card with suggestions, the transition rules of §2.1.
- **Tests:** `check-in` (opens at focus end; answered, closed, expired at 60 s, expired at break end; never present at the next focus start); suggestion rotation (no repeat twice in a row); the intention rules for Done, Partly, no answer, manual Start and auto-start; queue pick and swap.
- **Acceptance:** with an intention, finish a focus; the check-in and break card show together and the break counts down while the check-in is open; one tap closes the check-in; Done moves the task to finished and pulls the next queued one up; with auto-start focus on, the next focus starts with the right intention and no check-in left over. Phone keyboard open on the intention line: the room doesn't reflow (geometry check).

**Status (M2):** built; `scripts/m2-acceptance.mjs` passes at 1440 and 390 px. The check-in is a `checkIn: {recordId, until}` field on the session, set when a finished focus advances and cleared by any focus start, so it can never carry into the next focus. The keyboard check is emulated (a focused input in a 390 px window); a real phone keyboard is for the owner to try. The bar lifts with `visualViewport` and the room stays put.

## 6b. The rest, built as parallel features

M0–M2 were built one milestone at a time. **From here on (owner's decision, 1 December 2026), the remaining work (old M3–M11) is a set of independent features** that separate workers build in parallel. The milestone text below each feature is still the spec; the M numbers stay as names.

**How every feature works**
- Its own Orca workspace named "rebuild · <name>", in a worktree branched from the rebuild branch (`YunzheOVE/rebuild`) after the features it depends on have merged, and merged back when done.
- **UI** features are built by Claude (screens, rooms, art, styling, motion). **Core** features are built by Codex (state, storage, audio engine logic, data, pure functions with tests).
- A feature edits **only the files it owns** (listed below). Anything else it needs from another feature is used read-only, through the contracts step. If a feature truly needs a change in a file it doesn't own, it asks the coordinator instead of editing it.
- Conventional Commits, no pushing. Each worker runs its own typecheck, lint, tests and build before reporting. UI features also run their own browser acceptance script (`scripts/<name>-acceptance.mjs`, PASS/FAIL lines, built on `scripts/pw.mjs`), which saves screenshots to `docs/screenshots/<name>/`; nobody reads the screenshots in the loop, the owner looks at them. Core features rely on unit tests.
- No per-feature Codex review: Codex does one full check of everything before the switch-over.
- Keep it lean: no handling for rare multi-tab or timing edge cases unless data could be lost.
- Status notes went in `docs/status/<name>.md` during the build; those logs have since been removed from the repo. Screenshots under `docs/screenshots/` are local only (git-ignored).
- Files nobody edits after the contracts step, except the switch-over: `src/store/nook.ts`, `src/ui/nook-app.tsx`, `src/ui/timer-bar.tsx`, `src/core/schema.ts`, `src/core/room-alias.ts`, `src/app/(rebuild)/next/{layout.tsx,page.tsx,next.css}`, `package.json`, `eslint.config.mjs`, `scripts/pw.mjs`, and the contract files `src/rooms/{types,index}.ts`, `src/audio/types.ts`, `src/ui/sheet.tsx`. A feature that needs a new colour or utility uses Tailwind arbitrary values in its own files; shared tokens are tidied in the switch-over.

### Step 0 · contracts (UI, Claude; before wave 1, small)
The shared types and the empty slots every feature plugs into, so that afterwards no two features touch the same file. No behaviour changes; M1 and M2 acceptance still pass.
- `package.json`: the test script becomes a glob (`node --test "src/**/*.test.ts" "scripts/*.test.mjs"`), so new test files need no edit there.
- `src/rooms/types.ts`: `RoomDef`, `StoryFrame` (the named numbers per room: night, stove, snow, candle, rain…), `RoomLayout`, `Layer`, `RoomObject`, `LightId` (§3).
- `src/rooms/index.ts`: the room registry, importing `src/rooms/{cabin,greenhouse,study}/index.ts`, each a stub exporting `room: RoomDef | null = null`. `BUILT_ROOMS` in `nook.ts` is derived from it, so building a room never edits shared files.
- `src/rooms/view.tsx`: `<RoomView>` slot, today the placeholder canvas; `nook-app.tsx` renders it.
- `src/ui/sheet.tsx`: the sheet shell taken out of `top-bar.tsx`. `src/ui/panels/{sounds,day,settings,rooms}.tsx`: one stub body per panel; `top-bar.tsx` opens them.
- Slots in `nook-app.tsx`: `<NoteGreeting>` (`src/ui/note-greeting.tsx`), `<Notices>` (`src/ui/notices.tsx`, first-run hint and error states), `<SoundHost>` (`src/ui/sound-host.tsx`). Slot in `timer-bar.tsx`: `<DeskWindowButton>` (`src/desk-window/button.tsx`, renders nothing yet).
- Typed stubs (signatures, defaults, no logic) that core fills and UI codes against: `src/store/sounds.ts` (sounds store, `setLevel`, `toggleChannel`, `setMaster`, `applyPreset`, `setPauseOnBreak`, mute, the audio status `"locked" | "playing" | "muted" | "failed"`), `src/store/note.ts` (note store, `writeNote`, `dismissNote`, `greetingFor(now)`), `src/store/settings.ts` (`updateSettings`, `resetSettings`, `isFirstRun`), `src/store/objects.ts` (objects store, `toggleObject(room, id)`), `src/core/day-log.ts` (`todayCards`, `weekSummary`, `streak` signatures).
- **Done when:** typecheck, lint, tests, build, `m1-acceptance` and `m2-acceptance` pass, and each stub file says which feature owns it.
- **Status:** done. Notes for the features: import the registry as `@/rooms/index` (plain `@/rooms` resolves to the old app's `src/rooms.ts` until the switch-over); `keyStore` and `useStore` are exported from `store/nook.ts` for feature stores; mute moved to `store/sounds.ts`; stub arguments start with `_` (lint ignores them).

### Wave 1 · starts as soon as contracts is merged, all in parallel

**art-spike** (UI) · old M3 · depends on: nothing (it can even start before contracts)
- Owns: `src/app/(rebuild)/next/art-spike/`, `art/rooms/cabin/` (Blender scene, `render.py`), `public/spike/`, `docs/art-prompts.md`, `scripts/art-spike-acceptance.mjs`.
- Spec, gate and fallback: M3 below. The verdict and chosen pipeline go into §7 through the coordinator (the feature reports it; it doesn't edit this plan).
- **Gates wave 2:** the owner picks the pipeline.
- **Status:** done and merged. The owner chose code-drawn linocut on 1 December 2026 (verdict in §7, numbers in `docs/status/art-spike.md`). The comparison page stays at `/next/art-spike`.

**room-core** (core) · the pure half of old M4, M9, M10 · depends on: contracts
- Owns: `src/rooms/engine/{ease,lights,hit,governor}.ts` and their tests; `src/rooms/{cabin,greenhouse,study}/story.ts` and their tests.
- What: eased p and rest; light weights from a story frame; hit testing in both layouts; the budget governor (DPR 2 → 1.5 → 1, then 15 fps, then a still); `story()` for all three rooms per their stories (cabin: stove burns down, dusk to night, moon, snow and drifts; greenhouse; study: candle, city sleeps, rain eases). Pure, no pipeline dependency.
- Checks: the M4 tests (story at p = 0, 0.5, 1 and rest = 1, monotonic curves, light weights, hit tests, ease within 2 s without overshoot) for all three rooms.

**sound-core** (core) · the logic of old M5 · depends on: contracts
- Owns: `src/audio/{engine,mix,curves,limiter}.ts` and tests, `src/audio/rooms/{cabin,greenhouse,study}.ts` (channels and presets from the current CC0 set), `src/store/sounds.ts` (fills the contract).
- What: port `lib/audio.ts` and `lib/audio-mix.ts`; story-driven gain curves, last-minute settle, break mix, objects linked to channels, master limiter at −1 dBFS; locked / failed / muted states; own file, link and pause-on-break kept.
- Checks: the M5 `curves` tests and the existing `audio-mix` tests.

**sounds-panel** (UI) · the screens of old M5 · depends on: contracts (codes against `store/sounds.ts`; its full acceptance runs once sound-core has merged)
- Owns: `src/ui/panels/sounds.tsx`, `src/ui/sound-host.tsx`, `src/ui/top-bar.tsx` (the sound chip: Muted, "Tap to resume sound", Retry), `scripts/sounds-acceptance.mjs`.
- Checks: the M5 acceptance (fade-in on Start, tap to resume after reload, Retry on a failed channel, silent timer when Web Audio is blocked, mute, pause on break, the panel at both widths, no clipping on the master meter); the geometry check with the panel open and overflowing.

**day-core** (core) · the logic of old M7 · depends on: contracts
- Owns: `src/core/day-log.ts`, `src/core/note.ts` and tests, `src/store/note.ts`.
- Checks: the M7 `day-log` and `note` tests.

**day-panel** (UI) · the screens of old M7 · depends on: contracts (acceptance after day-core merges)
- Owns: `src/ui/panels/day.tsx`, `src/ui/note-greeting.tsx`, `scripts/day-acceptance.mjs`.
- Checks: the M7 acceptance (two cards with intentions and outcomes, empty state, migrated history with "Details start from …", the note greeting two days later, after a reload, gone on Dismiss).

**settings-core** (core) · the logic of old M8 · depends on: contracts
- Owns: `src/store/settings.ts`, `src/core/settings.ts` and tests.
- What: clamps and defaults, changes apply at once to an idle timer and to the next session when running, reset, first-run detection.

**settings-panel** (UI) · the screens of old M8 · depends on: contracts (acceptance after settings-core merges)
- Owns: `src/ui/panels/settings.tsx`, `src/ui/notices.tsx`, `scripts/settings-acceptance.mjs`.
- Checks: the M8 acceptance (settings apply, reset confirms in the panel, first-run state, each error state of §2.1 can be produced and reads right). The desk-window rows of §2.2 are checked by desk-window-ui instead.

### Wave 2 · after the owner's art verdict, and room-core merged

**cabin** (UI) · old M4 · depends on: art-spike verdict, room-core, contracts
- Owns: `src/rooms/cabin/` (except `story.ts`), `src/rooms/view.tsx`, `src/rooms/engine/{canvas,loop,cache}.ts` (the drawing side of the engine), `src/rooms/ink.ts` (the shared linocut helpers, for every room), `src/store/objects.ts`, `scripts/cabin-acceptance.mjs`.
- **Builds on the code linocut** the owner chose (§7): start from the spike's `src/app/(rebuild)/next/art-spike/{code-cabin,ink}.ts`. Move the shared ink helpers (carved edges, gouge hatching, paper grain, sky and moon, snow, flames, steam) into `src/rooms/ink.ts`, and the cabin drawing into `src/rooms/cabin/` as layers driven by room-core's `story.ts`. Leave the spike page and its files as they are. No images and no Blender. The static layers are cached per resize, and each orientation has its own composition. Open from the spike: the light pools read a little like round spotlights (radial gouge cuts would carve them), and the phone chair is a plain box seen from behind.
- Checks: the M4 acceptance and the budgets. **The owner approves the cabin before wave 3 starts.**

### Wave 3 · after the cabin is approved (and, for the desk window, the owner's 30-minute test)

**greenhouse** (UI) · old M9 · depends on: cabin
- Owns: `src/rooms/greenhouse/` (except `story.ts`), `src/ui/panels/rooms.tsx` (the Rooms panel, needed once there are two rooms), `scripts/greenhouse-acceptance.mjs`.
- Checks: the M9 acceptance (story at 1 min = 1 s on both layouts; switching rooms keeps the time and cross-fades; budgets with two rooms visited).

**study** (UI) · old M10 · depends on: cabin (runs beside greenhouse)
- Owns: `src/rooms/study/` (except `story.ts`), `scripts/study-acceptance.mjs`.
- Checks: as greenhouse, without the panel. Both rooms are drawn in code linocut with the cabin's `src/rooms/ink.ts` (§7).

**desk-window-core** (core) · logic of old M6 · depends on: the owner's results from `/next/pip-check` written into M1's status, room-core
- Owns: `src/desk-window/{support,watchdog,view}.ts` and tests.
- Checks: the M6 tests (view maths in both layouts, support check with and without `documentPictureInPicture`, watchdog to the still, never opening on an auto-started session).

**desk-window-ui** (UI) · screens of old M6 · depends on: desk-window-core, cabin
- Owns: `src/desk-window/{button,window}.tsx`, `scripts/desk-window-acceptance.mjs`; deletes `src/app/(rebuild)/next/pip-check/` when done.
- Checks: the M6 acceptance (the 30-minute run on the owner's machine is the owner's; the script covers open, pause, break, check-in in the ±5 slot, close and reopen, the unsupported tooltip, no button on phone, the geometry check with the window open).

### Wave 4 · last, after every feature has merged

1. **Full check** (Codex): one review of the whole rebuild branch; fixes go back to the owning side (UI or core) as small fix tasks.
2. **switch-over** (UI) · old M11: may edit any file. `/` becomes the new app, the old app and the legacy code of §5 are deleted, `/next` routes go, polish, accessibility pass, budgets re-measured, docs refreshed, status notes folded into this plan. Checks: the M11 acceptance. Preview deploy only after asking; **no push without the owner.**

**Status (switch-over, 2 December 2026):** the owner narrowed the launch to the Snow Cabin alone; wave 3 (greenhouse, study, desk window) is skipped for now. `/` serves the rebuild (`src/app/{layout,page}.tsx`, `nook.css`), `/next/*` redirects there (308), and the old app, the art-spike and pip-check pages and the legacy code of §5 are deleted, with `src/lib/{audio,timer,focus-log}.ts`, `src/config.ts` and the unused shadcn components. With one room the Rooms nav stays hidden, the desk-window slot and its settings row are gone, and every saved or linked room still falls back to the cabin. The migration is unchanged: `ws.*` is never written (m0-acceptance now uses the app on the migrated profile, reloads, and checks no second migration and `ws.*` byte for byte). Open from cabin's status were closed (`docs/status/cabin.md`). Acceptance re-run on `/`: cabin (55), m0 (heavy, running, fresh), m1, m2, sounds-panel, day-panel, settings-panel all pass; budgets 2.6 / 2.9 ms per frame on the phone proxy, 1.0 / 1.4 ms on desktop, still layers 19.5 ms. Not yet done from M11: `/impeccable polish`, the Lighthouse and accessibility pass, DESIGN.md / PRODUCT.md refresh, the preview deploy. **No push without the owner.**

| Wave | UI (Claude) | Core (Codex) |
| --- | --- | --- |
| 0 | contracts | |
| 1 | art-spike, sounds-panel, day-panel, settings-panel | room-core, sound-core, day-core, settings-core |
| 2 | cabin | |
| 3 | greenhouse, study, desk-window-ui | desk-window-core |
| 4 | switch-over | full check |

The milestone texts below are the spec the features above carry out.

### M3 · Art spike (spec for art-spike)
Timeboxed to 2 days, on a standalone page outside the app. It must prove the **linocut look** (carved lines, flat ink colours, paper grain) on the Snow Cabin, in both orientations, and compare the two ways of making it:

- **Blender:** a rough cabin scene with Freestyle lines and flat (toon or emission) shading in the sample's inks, rendered as ambient day and night plus stove, lantern and window passes, as WebP, and one **reference render with all lights on**, straight from Blender.
- **Drawn in code:** the same cabin at production intent, carved hatching and flat inks on paper grain, built up from the sample's code sketch. Linocut is flat by nature, so code may carry it well.

The page shows both side by side at several story states; for Blender it mixes the passes additively. Gemini prompts for any textures the Blender scene needs (paper, wood grain, carved-print references) are written to `docs/art-prompts.md` first.
- **Gate:** the owner picks one of the two (or neither), both crops side by side with the sample. The chosen pipeline must also pass its own checks:
  - *Blender:* (1) the WebP passes at "all lights on" match the reference render with no visible banding or colour shift; (2) a code-drawn flame sits within 2 px of the rendered stove mouth in both orientations; (3) images stay within budget: ≤ 1.2 MB per room, ≤ 450 KB before first paint; (4) `render.py` re-renders the room from scratch, unattended, in under 30 minutes, with the same output.
  - *Code:* (1) the static layers draw once per resize in ≤ 50 ms on the phone proxy, then are cached; (2) the per-frame budget of this section holds with every code layer on; (3) the look holds at DPR 1, 2 and 3 (lines stay carved, not hairline or blurry).
- **If neither passes, or Blender or the assets stall past the timebox:** the fallback pipeline is one owner-approved painted plate per room (a single neutral light, so it can't drift), with all lighting done in code over it. The verdict and the pipeline go into §7.

### M4 · Room engine and Snow Cabin, finished (spec for room-core and cabin)
Layered canvas engine for the pipeline M3 chose, with the budgets above. `story()`, eased p and rest. Snow Cabin at production quality in landscape and portrait, with its code sketch as fallback. Touchable stove, lantern and window with visible markers, labels and keyboard chips. Calm and reduced motion. The alias map routes `?room=` and saved rooms here (every old id falls back to the cabin until its room exists). **The owner approves this room before any other room is started.**
- **Tests:** `story()` at p = 0, 0.5, 1 and rest = 1 (values and monotonic curves); light weights from a story frame; hit testing in both layouts; the eased value reaches its target within 2 s and never overshoots; image failure keeps the code sketch.
- **Acceptance:** at 1 min = 1 s the stove burns down to embers, dusk turns to night and the moon rises, and the snow thickens and drifts climb the sill, with no ghosting. Pause damps the stove and holds the room. The break warms the fire back to its resting burn, glows the lantern low and boils the kettle; stoking and lighting still show on a break. Restart eases back. With real input (mouse, keyboard, touch emulation), the stove, lantern and window toggle and their markers can be found without hovering. A tap on the empty room brings back faded controls. Calm motion and system reduced motion still the snow but the stove still burns down. Budgets met. Phone shows the portrait composition with the stove and window visible above the bar.

### M5 · Sound that follows the room (spec for sound-core and sounds-panel)
Port the audio engine. Room channels and presets. Story-driven gain curves, the last-minute settle, the break mix, objects linked to channels, the master limiter. The Sounds panel rebuilt as a phone-style settings sheet. Own file, link and pause-on-break kept.
- **Tests:** `curves` (gain per channel over p and rest, window-open boost, settle in the last minute, worst-case summed gain with every channel at full and the boost on stays at or below master); existing `audio-mix` tests kept.
- **Acceptance:**
  - Sound fades in on Start and never starts loud. The rain audibly thins over the session, and opening the window (by click, key and tap) raises it. The last minute settles; breaks switch mix.
  - Every channel at full with the window open doesn't clip (meter on the master bus).
  - Reloading mid-focus shows "Tap to resume sound", and one tap resumes the right mix at the right point.
  - A recording that fails to decode, or a link that won't embed, shows Retry while the rest plays. Blocking Web Audio leaves a silent timer with visual cues.
  - Mute and pause-on-break work; sound plays while the panel is open. The panel matches the settings-sheet habit at both widths.

### M6 · Desk window (spec for desk-window-core and desk-window-ui)
Built on M1's check. The button and the "open it when I press Start" setting (clicks only). The window draws its own canvas from `story()`; the watchdog falls back to the still vignette with a live clock. Check-in buttons take the ±5 slot. Feature detection, the unsupported tooltip, the error toast.
- **Tests:** view maths for both layouts; the support check (with and without `documentPictureInPicture`); the watchdog switches to the still after missed frames; opening never happens on an auto-started session.
- **Acceptance (Chrome, owner's machine):** open from the bar; switch to another app, hide and mute the main tab, and the window stays on top and keeps the right time for 30 minutes. Pause there pauses the main tab. The break and the check-in show in it, with the geometry check passing. Close and reopen. Safari or Firefox: the button is disabled with the explanation. Phone: no button.

### M7 · Day page and note to tomorrow (spec for day-core and day-panel)
The Day panel (today's cards, the compact week summary, finished tasks), the note field and the greeting card. Same 60-day window as today. Replaces Stats and "Today's focus".
- **Tests:**
  - `day-log`: a record on completion with `focusedMs`, totals, the week, a streak across a missing day, pruning at 60 days, an estimated record.
  - `note`: not shown on the day written; shown on the next open day, after a skipped day too; shown again after a reload until dismissed; gone after dismiss; an edit the same day replaces the text; a later note replaces an older undismissed one; not shown if the clock goes back before `writtenOn`; a date change while open waits for idle.
- **Acceptance:** two sessions with check-ins show as two cards with their intentions and outcomes; the empty state shows on a fresh profile; migrated history shows totals with "Details start from …"; a note written today greets you two days later (clock set forward), survives a reload, and goes on Dismiss.

### M8 · Settings, first run and error states (spec for settings-core and settings-panel)
Settings panel (all of §2.3), the first-run hint, the error and storage-blocked states. `/impeccable critique` and `audit` on everything so far.
- **Tests:** settings clamps and defaults; first-run detection.
- **Acceptance:** settings changes apply at once to an idle timer and to the next session when running; reset confirms in the panel; a fresh profile shows the first-run state; each error state of §2.1 and §2.2 can be produced and reads correctly.

### M9 · Greenhouse (spec for greenhouse)
The second room in the approved pipeline and the linocut style, plus the Rooms panel now that there are two. Its own art prompts first. Alias map updated (kyoto, deepsea, greenhouse now land here).
- **Tests:** the room's `story()` and hit testing; a room switch keeps the session and brings the room's mix.
- **Acceptance:** the whole story at 1 min = 1 s on both layouts; switching rooms during focus keeps the time and cross-fades; budgets met with two rooms visited.

### M10 · Rain Study (spec for study)
The third room, the same way, in linocut: the candle burns down, dusk to night, the city sleeps, the rain eases (sample 1's story). Alias map updated (tokyo, newyork now land here).
- **Tests and acceptance:** as M9.

### M11 · Polish and switch over (spec for switch-over)
`/impeccable polish`, web-design-guidelines review, accessibility pass (focus order, contrast on glass, live regions, keyboard for every object), budgets re-measured, README / DESIGN.md / PRODUCT.md refreshed for the new look, sound credits updated. `/` switches to the new page, and the legacy code in §5 is deleted. Preview deploy on Vercel; **ask before any push**.
- **Acceptance:** every row of §2.4 checked on the preview. A full day's flow: first run → intention → focus with the desk window → check-in → break → three more rounds → long break → Day page → note → next-day greeting. Lighthouse accessibility ≥ 95. The geometry check passes everywhere. Loading the preview with a copy of the owner's real `ws.*` data migrates it, and the old build, pointed at the same profile, still works.

---

## 7. How the art gets made

**Verdict (1 December 2026): the owner chose code-drawn linocut (option A) for all rooms; Blender is out.** In the M3 spike Blender failed its gate 1: stepped inks don't add up, so with all lights on, 18 % of 16 px blocks (18.6 % desktop, 17.8 % phone) were off from the reference render by more than 8 levels. It also framed poorly on phones, where one tall camera takes in too much ceiling and floor. The code cabin met every check of its gate: static layers 33 ms at DPR 3 on the phone proxy, 4.2 / 10.1 ms per frame (median / p95), sharp at every DPR, no image bytes. Numbers in `docs/status/art-spike.md`. The rooms are drawn in code from `src/rooms/ink.ts`; there are no light passes and no painted plates, and the rest of this section is kept as the record of how the choice was made.


The four samples are quick sketches drawn in code; they settle the look, not how the real rooms get made. The owner chose **linocut** (sample 3), which changes the trade-offs below: a linocut is flat inks, carved lines and paper, so the "painterly, not flat" row now asks for *carved and printed, not vector-clean*. Code is a much stronger candidate for linocut than it was for gouache, which is why M3 compares Blender against code. There are three ways to make them.

| | A · Drawn in code (canvas or SVG) | B · Painted layers from Gemini | C · Blender scenes pre-rendered to WebP layers |
| --- | --- | --- | --- |
| **Painterly, not flat** | Weakest. Jittered shapes and paper grain read as a painted illustration, not a painting. More richness means more code, and it tops out early. | Strongest. Real brush texture, soft light, believable clutter. | In between, and it must be proven. Raw renders look like 3D CG. The painted look comes from flat, toon-like materials with painted textures, Blender's Kuwahara compositor filter (brush-like strokes, Blender 4.0+), and the paper grain the canvas already adds on top. Clay (sample 4) comes almost for free; gouache (sample 1) is what the spike tests. |
| **Same room across light states** (day to night, candle, rain, lamp, break) | Perfect. The geometry is shared and light is a number, so it changes continuously. | Weakest. Each light state is a new generation. Even with "same image, only change the light" edits, objects shift and the window changes shape, so a cross-fade ghosts. Every touchable light multiplies the images (lamp on or off × day or night × candle). A single plate lit in code avoids the drift but loses painted light. | Perfect and continuous. The scene renders once per light: an ambient pass for day and one for night, then one pass per light source (candle, lamp, window daylight, stove). Light adds up, so the canvas mixes the passes with additive blending at the strengths `story()` gives. The candle dims smoothly and the lamp toggles at any time, with no image per combination. A portrait camera in the same scene gives the phone composition with identical lighting. |
| **File size and load** | No images. 11–16 KB of JS per room (the sample scene files). Instant; the static layers are cached per resize. | About 6 plates per room (3 lights × 2 orientations) at 200–300 KB WebP: about 1.5 MB per room, more with lamp combinations. About 500 KB before first paint (start and end plates). One plate per orientation if lit in code. | 2 ambient plates at 200–300 KB plus 3–4 light passes per orientation. Passes are mostly black and soft, so they render at half size and compress to about 30–60 KB each. About 0.8–1.1 MB per room, about 400 KB before first paint. (Estimates; M3 measures them.) |
| **Effort** | All mine, by iteration, and each new room starts from scratch. No owner time. | Owner: 6+ images per room plus rerolls, about 1–2 hours a room. Mine: prompts, honest review, measuring each image to line up the code layers, and working around drift. | Mine and the largest up front: modelling each room through the Blender MCP (furniture from Poly Haven and similar libraries, `generate_3d` for one-off props), setting up the look once, writing the render script. After that, re-rendering any change is cheap. Owner: keep Blender open with the MCP add-on while renders run on their machine (it was not running when this plan was written), review the results, and generate a few Gemini textures. |

**Original recommendation (for gouache): C, Blender scenes pre-rendered to light layers.** For linocut, M3 decides between C (Freestyle lines and flat shading) and A (drawn in code); either way code draws the moving parts on top (flame, rain, snow, steam, scrolling hills) exactly as the samples do. "The room keeps time" means one room passing smoothly through many light combinations. Additive light passes are the only one of the three that gives a richer-than-code room and keeps it perfectly consistent, with no image per combination and the lightest download of the two image routes. Gemini still does what it is best at where consistency doesn't matter: tileable textures (wallpaper, wood, quilt), the view through the window, the paintings on the wall.

**The risk is the painterly look, and whether compressed passes add up to the real render,** so C is proven before the engine depends on it:

1. **M3, the art spike** (2-day timebox, standalone page): Blender and code side by side on the Snow Cabin; the gate in §6 checks the owner's verdict on the look, then the chosen pipeline's own checks (for Blender: passes against an all-lights reference render at both crops, alignment, bytes, an unattended repeatable render; for code: draw cost and sharpness at every DPR).
2. **If it fails, or Blender or assets stall:** the fallback is **one owner-approved painted plate per room and orientation** (Gemini, a single neutral light, so it can't drift), with darkening, glows and window light all drawn in code from `story()`. The code sketches remain the last fallback.
3. **If Blender passes:** M4 builds the Snow Cabin for real; `render.py` writes the WebP layers and a `layout.json` with the stove mouth, lantern, window and hit areas projected from 3D, so the code layers line up without hand measuring. **If code wins:** the room modules hold the layout directly. Either way M9 and M10 add one room each, only after the owner approves the Snow Cabin.

**Prompts and review** follow new-app's assets step: prompts go in `docs/art-prompts.md` (the cabin's in M3, each later room's at the start of its milestone), the owner generates the images, and I review each one honestly before it is used. **Needs art:** M3 (spike), M4, M9, M10. *Since the verdict, the rooms need no generated images; prompts are only for references if a room needs one.*

**Sounds:** the current CC0 set covers the three rooms (rain, fire, café, wind, crickets, train, music). Any new sound (kettle whistle, sash, stove door) is CC0, listed for the owner's approval before download, and credited in `docs/sound-credits.md`.

---

## 8. Left out, on purpose

- **C, Lit Windows** (anonymous live presence) and **study with a friend by link**. *Later*, if the owner wants social. Both need a realtime backend.
- Accounts, sync between devices, any backend or server function.
- Game mechanics: coins, unlocks, collections, pets, quests, streak rewards. The streak is shown as a plain fact only.
- Flow mode (counting up with an earned break), and a "finish early with credit" button. Only ±5 is in.
- Longer history than today's 60 days, opening past days, and new history controls (export, clear history). Deferred.
- Removing the old `ws.*` keys. Deferred to a release after the owner confirms the switch.
- Matching real weather or location.
- App or site blocking.
- The nine photo rooms, the fourteen "coming soon" rooms and the other retired items in §2.4. The launch has three rooms. Night Train (sample 4) is a candidate for later.
- A desk window on Safari, Firefox before support, or phones. They get the tab title instead.
- Installable PWA and offline caching beyond what the browser already does.
- Analytics, onboarding funnels, sharing or growth features. The `?room=` link stays because it costs nothing.

## 9. Decisions at the plan gate

Settled by the owner on 1 December 2026:

1. **Style:** sample 3, the Snow Cabin linocut, for every room.
2. **Launch rooms:** Rain Study, Greenhouse, Snow Cabin. Build order: Snow Cabin (M4), Greenhouse (M9), Rain Study (M10).
3. **Check-in default:** on (as recommended; unchanged).
4. **Art pipeline:** M3 compares Blender (Freestyle lines + flat shading) with drawing the linocut in code; same gate and fallback otherwise.
