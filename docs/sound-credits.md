# Sound credits

The sound loops in `public/sounds/` are released under [CC0](https://creativecommons.org/publicdomain/zero/1.0/). No attribution is required, but sources are listed below. The original Freesound recordings are 96 kbps loops. New fireplace and wind sounds are CC0 generated ambience from SFXMint, edited to soften peaks, band-limit harsh frequencies, and crossfade the loop; 24 kHz stereo PCM WAV avoids encoder padding.

| File | Recording | By |
| --- | --- | --- |
| `rain.mp3` | [Rain_Hitting_Window_9](https://freesound.org/people/SignatureSoundsOrg/sounds/869851/) | SignatureSoundsOrg |
| `fire-soft.wav` | [Low Embers Fireplace Crackling 52](https://sfxmint.com/sounds/ambience-fireplace-52) | SFXMint |
| `cafe.mp3` | [Ambience-cafe001](https://freesound.org/people/samyi/sounds/382314/) | samyi |
| `wind-soft.wav` | [Soft Breeze Wind Ambience 58](https://sfxmint.com/sounds/ambience-wind-58) | SFXMint |
| `train.mp3` | [train interior ambience 1a](https://freesound.org/people/Yoyodaman234/sounds/341208/) | Yoyodaman234 |
| `crickets.mp3` | [Crickets At Night - Raw sound](https://freesound.org/people/Defelozedd94/sounds/522299/) | Defelozedd94 |

The retired source files were removed in the rebuild (M0); they were `fire.mp3` ([Crackling Flames (loop)](https://freesound.org/people/NickTayloe/sounds/813328/) by NickTayloe) and `wind.mp3` ([Strong wind interior roomtone](https://freesound.org/people/xkeril/sounds/708747/) by xkeril).

## Built-in study music

| Track | Source |
| --- | --- |
| Cat Café (`cat-cafe.mp3`) | TAD, [lofi Compilation](https://opengameart.org/content/lofi-compilation), CC0; original filename Cat caffe.mp3 |
| Moonlit Piano | Original procedural instrumental, soft felt-style piano; local WAV |
| Golden Hour | Original procedural instrumental, mellow electric piano and soft beat; local WAV |
| Blue Hour Jazz | Original procedural instrumental, syncopated keys and brushed rhythm; local WAV |
| Ambient Pad | Original warm lo-fi option rendered in browser |

The original pieces are roughly one minute long, with evolving chord progressions and melodies. They use gentle dynamics and crossfaded loop endpoints. Files load only when selected and music is enabled, and the existing normalized mixer controls their loudness.

Brown noise and the optional ambient pad are generated in the browser (`src/lib/audio.ts`). All ambience passes through RMS/peak-based gain trimming, a perceptual master volume curve, and a gentle mix compressor. The end-of-session chime has a separate, reduced gain.
