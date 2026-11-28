<p align="center">
  <img src=".github/readme/nook-icon.svg" alt="Nook logo" width="96" />
</p>

<h1 align="center">Nook</h1>

<p align="center">
  <strong>A cozy pomodoro timer for studying.</strong><br />
  Pick a room, and watch it change as you focus: a candle burns down, tree lights come on, a latte empties, a sprout grows.
</p>

<p align="center">
  <a href="https://pomodoro-theta-beige.vercel.app"><strong>Open Nook</strong></a> ·
  <a href="https://pomodoro-theta-beige.vercel.app/?room=xmas">Christmas cabin</a> ·
  <a href="PRODUCT.md">Product notes</a>
</p>

<p align="center">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-16-111111?style=flat-square" />
  <img alt="Canvas" src="https://img.shields.io/badge/rooms-HTML%20canvas-6b74e0?style=flat-square" />
  <img alt="Web Audio" src="https://img.shields.io/badge/sound-Web%20Audio-3fb08c?style=flat-square" />
  <img alt="No account" src="https://img.shields.io/badge/account-none-ffb45e?style=flat-square" />
</p>

<p align="center">
  <img src=".github/readme/room-study.png" alt="The rainy study: a clock over a wet window with blurred city lights, and a candle on the desk below" width="900" />
</p>

## Try it

- **Start a session** with the big button or the space bar. Settings and Sounds tuck away while you focus, and Pause brings them back.
- **Switch rooms** in Settings. Each room has its own sound mix and its own way of showing time passing, and on a break each one relaxes (the lamp switches on, the fire flares up, the rain eases).
- **Mix your sound** in Sounds: rain, fireplace, café murmur, brown noise and a soft lo-fi pad, all made in your browser, so they work offline. You can also add your own audio file or a YouTube or Spotify link.
- **Close the tab by accident?** Nook picks up where you left off, and the countdown also shows in the tab title.
- **Share a room** with a link like [`?room=forest`](https://pomodoro-theta-beige.vercel.app/?room=forest).

### Rooms

| Christmas cabin | Café |
| :---: | :---: |
| ![A log cabin with a decorated tree, a stone fireplace with stockings, snow outside and a mug of cocoa](.github/readme/room-xmas.png) | ![A café window seat with a chalkboard menu, pendant lamps, a rainy street outside and a latte glass](.github/readme/room-cafe.png) |
| **The tree lights up as you focus** | **Your latte empties as you focus** |

| Forest cabin | Rainy study |
| :---: | :---: |
| ![A wooden cabin with plants and a lantern, misty pines in the rain outside, and a small pot with a sprout](.github/readme/room-forest.png) | ![A desk by a wet window at night with a candle, a lamp and books](.github/readme/room-study.png) |
| **A sprout grows and blooms** | **The candle burns down** |

## Quick start

Requires Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open [localhost:3000](http://localhost:3000). Run tests with `npm test`.

| Key | Action |
| --- | --- |
| Space | Start or pause |
| M | Mute |
| F | Full screen |

## Make it yours

Most things change in the app's **Settings** and **Sounds** panels, saved in your browser. To change the defaults in code:

| What | Where |
| --- | --- |
| Session lengths, rounds, auto-start, default room | [`src/config.ts`](src/config.ts) (`DEFAULT_SETTINGS`) |
| Each room's sound mix, and the preset buttons | [`src/config.ts`](src/config.ts) (`SCENE_SOUNDS`, `SOUND_PRESETS`) |
| The rooms themselves | [`src/lib/scenes.js`](src/lib/scenes.js) |
| How each sound is made | [`src/lib/audio.ts`](src/lib/audio.ts) |
| Interface colors | [`src/app/theme.css`](src/app/theme.css) |

## How it works

- **The timer** keeps an end time instead of counting ticks, so it stays right in background tabs and survives a reload ([`src/lib/timer.ts`](src/lib/timer.ts)).
- **Each room** is painted on a canvas in two still layers (the view outside and the room) plus a few moving parts per frame: rain or snow, flames, steam and the room's timer object. It runs at up to 30 frames a second and pauses when the tab is hidden.
- **Sound** is generated with the Web Audio API: filtered noise for rain, fire and café murmur, and a four-chord pad rendered once and looped ([`src/lib/audio.ts`](src/lib/audio.ts)).
- **Everything stays in your browser:** settings, today's session count and the current session live in `localStorage`. There's no server or account.

[Product notes](PRODUCT.md)
