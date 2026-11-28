# Window Seat

A cozy study timer. A candle on your desk burns down as you focus, rain runs down the window, and the lamp warms up when it's time for a break. The sounds are generated in your browser, so they work offline.

## Run it

```
npm install
npm run dev
```

Then open http://localhost:3000.

| Key | Action |
| --- | --- |
| Space | Start / pause |
| M | Mute |
| F | Full screen |

## Customize it

You can change most things in the app's **Settings** and **Sounds** panels (saved in your browser). To change the defaults in code:

| What | Where |
| --- | --- |
| Session lengths, rounds, auto-start, default theme | `src/config.ts` (`DEFAULT_SETTINGS`) |
| Default sound mix and the preset buttons | `src/config.ts` (`DEFAULT_SOUNDS`, `SOUND_PRESETS`) |
| Colors of each theme (night, dusk, morning) | `src/app/theme.css` |
| The room: window, lamp, books, candle | `src/components/room.tsx` and `src/app/room.css` |
| How each ambient sound is made | `src/lib/audio.ts` |
| Text and buttons on top of the room | `src/components/timer-app.tsx` and `src/app/ui.css` |

To add a theme, copy one block in `theme.css`, rename it, and add the name to `ThemeName` in `src/config.ts`, to the theme buttons in `src/components/settings-panel.tsx`, and to the theme list in `THEME_SCRIPT` in `src/app/layout.tsx`.

## Check it

```
npm test        # timer and link tests
npm run lint
npm run build
```
