<p align="center">
  <img src=".github/readme/icon.svg" alt="Pomodoro logo" width="96" />
</p>

<h1 align="center">Pomodoro</h1>

<p align="center">
  <strong>A cozy pomodoro timer for studying.</strong><br />
  The room keeps time: over a focus the stove burns down, dusk turns to night and the snow drifts in.
</p>

<p align="center">
  <a href="https://nook-timer.vercel.app"><strong>Open Pomodoro</strong></a> ·
  <a href="PRODUCT.md">Product notes</a> ·
  <a href="docs/PLAN.md">Plan</a>
</p>

<p align="center">
  <img src=".github/readme/cabin.jpg" alt="The Snow Cabin as a linocut print halfway through a focus: night coming on outside the window, the moon up, the stove burning lower" width="900" />
</p>

## How it works

One page, no server: a Next.js app that runs entirely in the browser and keeps everything in `localStorage`.

| Layer | Stack |
| --- | --- |
| App | Next.js 16 (App Router, `/` prerendered static), React 19, TypeScript 5 |
| UI | Tailwind CSS 4, Base UI dropdown (shadcn), Lucide icons; Alegreya + Alegreya Sans |
| Room | Canvas 2D, drawn in code as a linocut print, no image assets |
| Sound | Web Audio graph with a master limiter; looped files in `public/sounds/` |
| State | `useSyncExternalStore` stores over `nook:*` keys in `localStorage`, synced across tabs |
| Checks | `node --test` unit tests, ESLint, `tsc`, Playwright acceptance scripts (headless) |

**Data flow**

```text
click / key / tick (4 Hz)
      │
      ▼
store/nook.ts  act() ──► core/settle.ts ──► core/complete.ts + core/timer.ts   (pure)
      │                       │
      │                       └─► localStorage  nook:session · nook:days · nook:queue · nook:settings …
      ▼                                  ▲  storage event keeps other tabs in step
React (ui/*) re-renders ◄────────────────┘
      │
      ├─► rooms/view.tsx    reads the session each frame and prints the room
      └─► ui/sound-host.tsx  drives audio/engine.ts to follow the room's story
```

The timer stores an end time, not a count of ticks, so it stays right in background tabs, survives a reload and agrees across tabs. Data from the earlier version (`ws.*`) is migrated once on load and never written, so rolling back finds it intact.

**Folder map**

| Path | What lives there |
| --- | --- |
| `src/app/` | Layout, the one page, design tokens (`nook.css`) |
| `src/core/` | Pure logic: timer, completion, check-in and tasks, migration, schema (unit tested) |
| `src/store/` | Client stores and actions over `localStorage` |
| `src/ui/` | Top bar, timer bar, check-in card, sheets; `ui/panels/` holds Tasks, Sounds, Day, Settings |
| `src/rooms/` | Room engine (`engine/`), linocut inks (`ink.ts`), the Snow Cabin (`cabin/`) |
| `src/audio/` | Web Audio engine, mixes, chime, limiter |
| `src/lib/` | Music-link parsing and bundled tracks |
| `scripts/` | Acceptance scripts (`*-acceptance.mjs`) on `pw.mjs`, the migration oracle |
| `public/sounds/` | Ambient loops ([credits](docs/sound-credits.md)) |
| `docs/` | [`PLAN.md`](docs/PLAN.md), [`RESEARCH.md`](docs/RESEARCH.md), [`sound-credits.md`](docs/sound-credits.md) |

**Local commands** (Node.js 20 or newer)

| Task | Command |
| --- | --- |
| Install and run | `npm install`, then `npm run dev` and open [localhost:3000](http://localhost:3000) |
| Types, lint, unit tests | `npm run typecheck`, `npm run lint`, `npm test` |
| Production build | `npm run build && npx next start -p 3000` |
| Browser acceptance | `node scripts/<name>-acceptance.mjs --base http://localhost:3000` for `m0`, `m1`, `m2`, `cabin`, `day-panel`, `settings-panel`, `sounds-panel` (needs `playwright-cli`; headless) |

Acceptance screenshots go to `docs/screenshots/`, which is git-ignored.

## Try it

- **Start a session** with the big button or the space bar. Type what you'll get done on the intention line; at the end a check-in asks how it went, and the break card suggests something to do away from the desk.
- **Touch the room.** Stoke the stove, light the lantern, open the window, by click, tap or keyboard (each object has a marker). Stoking brings the fire up; an open window lets the wind and rain in.
- **Mix your sound** in Sounds: fire, wind, rain, lo-fi and soft noise, with presets, or your own file or a YouTube or Spotify link. The mix follows the room as the session goes on.
- **See your day** in Day: today's sessions with their intentions, the week, and a note to tomorrow.
- **Close the tab by accident?** Pomodoro picks up where you left off, and the countdown also shows in the tab title.

| Key | Action |
| --- | --- |
| Space | Start or pause |
| M | Mute |
| F | Full screen |

[Product notes](PRODUCT.md) · [Design](DESIGN.md)
