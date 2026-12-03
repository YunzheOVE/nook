<p align="center">
  <img src=".github/readme/icon.svg" alt="Pomodoro logo" width="96" />
</p>

<h1 align="center">Pomodoro</h1>

<p align="center">
  <strong>A cozy pomodoro timer for studying.</strong><br />
  The cabin keeps time as you focus: dusk turns to night, the stove burns lower, and snow drifts past the window.
</p>

<p align="center">
  <a href="https://nook-timer.vercel.app"><strong>Open Pomodoro</strong></a> ·
  <a href="PRODUCT.md">Product notes</a> ·
  <a href="DESIGN.md">Design</a>
</p>

<p align="center">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-16-111111?style=flat-square" />
  <img alt="Canvas" src="https://img.shields.io/badge/room-Canvas%202D-6b74e0?style=flat-square" />
  <img alt="Web Audio" src="https://img.shields.io/badge/sound-Web%20Audio-3fb08c?style=flat-square" />
  <img alt="No account" src="https://img.shields.io/badge/account-none-ffb45e?style=flat-square" />
</p>

<p align="center">
  <img src=".github/readme/cabin.jpg" alt="The Snow Cabin at dusk, with a lit lantern, a wingback chair, and a cat curled up on the rug" width="900" />
</p>

## Try it

- **Start a session** with the big button or `Space`, and adjust on the fly with `-5` / `+5`. The interface fades back while you focus so the room stays calm.
- **Touch the room.** Click the wood stove to stoke the fire, light the desk lantern, or crack open the window to let the wind and rain in—works in every mode, including breaks.
- **Make the cabin yours.** Open **Decor** to try Hearth, Alcove, or Nordic, then mix furniture and wall accents. Pick a cat, dog, or owl for company and click its marker to pet it.
- **Keep one focus task.** Type what you want to finish right on the timer bar or queue tasks in **Tasks**. When a session ends, a quick check-in asks how it went and the break card nudges you away from the desk.
- **Mix your soundscape** in **Sounds**: blend wood stove, wind, rain, lo-fi music, and soft noise with presets, or drop in your own audio file or a YouTube/Spotify link.
- **Look back on your day** in **Day**: today's finished sessions, weekly streak, and a short note to tomorrow. Everything stays in your browser—no account needed.

### Inside the cabin

| Customize the cabin | Soundscape mixer |
| :---: | :---: |
| ![Decor tray below the Alcove cabin, with a bookcase and a companion cat](.github/readme/decor.jpg) | ![Bottom Sounds panel with Mix and Music tabs and aligned ambient sliders](.github/readme/sounds.jpg) |
| **Change the room live with presets and individual pieces** | **Blend ambient channels or pick a lo-fi track** |

| Tasks & focus queue | Day log & note to tomorrow |
| :---: | :---: |
| ![Tasks sheet showing the current focus task and up-next queue](.github/readme/tasks.jpg) | ![Day sheet showing weekly summary and a note saved for tomorrow](.github/readme/day.jpg) |
| **One current focus task on the bar, with a calm queue beside it** | **Review your day and leave a short note for tomorrow** |

## Quick start

Use Node.js 24 to run the app and tests.

```bash
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Run tests with `npm test`.

| Key | Action |
| --- | --- |
| `Space` | Start or pause |
| `M` | Mute |
| `F` | Full screen |

## How it works

- **Accurate timer:** tracks an end timestamp rather than tick counts, so it stays accurate in background tabs, survives reloads, and stays in sync across tabs.
- **Live illustrated room:** painted directly on an HTML canvas as a linocut print—no heavy video loops—reacting to focus progress, breaks, and what you touch.
- **Bottom panels:** Tasks, Sounds, Day, and Settings share a steady footprint. Decor opens in a shorter tray so you can see changes as you make them.
- **Local-only:** tasks, settings, sound mixes, cabin choices, and your day log live in your browser's `localStorage` with zero server or sign-in.

[Product notes](PRODUCT.md) · [Design](DESIGN.md) · [Build plan](docs/PLAN.md)
