# Nook rebuild: research

1 December 2026. Branch `YunzheOVE/rebuild`.

**The brief changed during this research.** The first brief was "same features, better look, better code". The owner then widened it: the core is still a study (pomodoro) timer, but it should feel more creative, interactive, fun and useful. The scenes in the current app don't look nice or creative enough. The owner's answers so far:

- **Calm ambience, not a game.** No progression, collecting, pets or quests. The creativity comes from the scenes, the ambience, things you can touch and study rituals.
- **Mainly for the owner.** Tuned for one person's daily use. No onboarding funnels and no growth features.
- **Solo or social is still open.** Social ideas stay in this document, each marked if it needs a backend or accounts.

`docs/PLAN.md` and the style samples are on hold until a direction is chosen from section 6.

Contents: [1. The app today](#1-the-app-today) · [2. Products studied](#2-products-studied) · [3. What makes people come back](#3-what-makes-people-come-back) · [4. Keep, skip, gap](#4-keep-skip-gap) · [5. Ideas for us](#5-ideas-for-us) · [6. Three directions](#6-three-directions) · [7. Tech options](#7-tech-options) · [8. Sources](#8-sources)

---

## 1. The app today

I read the code, ran it (`next dev`, Next.js 16.4.6) and clicked through every screen at 1440×900 and 390×844. Screenshots were saved to `docs/screenshots/current/` (local only, not in the repo). Prefix `desktop-` or `phone-`, then a number for the state. `room-*.webp` are the other rooms.

### Features and states (the scope to carry over)

| Area | What it does today | Screens |
| --- | --- | --- |
| **Timer** | Focus, short break, long break as tabs. Lengths 1–120 / 1–30 / 1–60 min. 2–8 rounds before a long break. Start, pause, resume, restart, skip (skip gives no credit). Auto-start breaks and/or focus. Space, M (mute), F (full screen). The countdown shows in the tab title. Time is kept as an end timestamp, so it stays right in background tabs and survives a reload. | `01`, `09` running, `10` paused, `11` break |
| **Session end** | Choice of chime (wind chime, bell, singing bowl, off) with a Test button. Optional browser notification when the tab is hidden. Screen readers hear it through a polite live region. | Settings |
| **Progress** | Round dots under the clock. While focus runs, the mode line becomes a thin progress bar. A status pill bottom left shows "N sessions today" or "1 of 4 · Focus". | `02`, `09` |
| **Task** | A "What are you working on?" pill under the clock, which you can tick done. A queue of up to 20 next tasks drops down from it. The pill is read-only during focus. Finished tasks go to the log. | `02`, `03` |
| **Rooms** | 9 rooms are available: Tokyo, New York, Kyoto, Iceland, Alps, Greenhouse (the default), Train, Observatory, Deep-sea. Each is an AI-generated photo (WebP) with canvas overlays on top: rain on the glass, snow, steam, fireflies, aurora, train lights. A procedural, code-drawn version of each room shows while the photo loads. 14 more rooms are listed as "on their way". The gallery filters by category, and a quick dropdown switches rooms on desktop. `?room=` links work. | `05`, `12`, `room-*` |
| **Room controls** | Time outside: day, sunset, night or "My clock". The lamp switches on and off. Hidden hotspots in the picture switch a room's sounds and its lamp. Calm motion (plus the system's reduced-motion setting) stills the effects. | `08` |
| **Sounds** | Master volume. Each room offers 3–5 channels from 8 sounds: 6 CC0 recordings, generated brown noise, and lo-fi music, which is 4 bundled tracks or a generated pad. Each channel has a toggle and a slider. Each room has 2–3 presets. Optional pause during breaks. You can add your own audio file (for this visit only) or a YouTube/Spotify link, which plays in an embedded player. Sound also plays while the mixer is open, so you can tune it. The status pill shows the mix name and state, and clicking it mutes. | `06` |
| **Stats** | Sessions today, time focused today, streak of days, a 7-day bar chart and tasks finished this week. The log keeps 60 days. | `07` |
| **Settings** | Minutes, long-break interval, time outside, auto-start toggles, auto-fade of the controls while focusing, calm motion, completion sound, notifications, a "Today's focus" card with today's tasks, and reset to defaults. | `08` |
| **Focus mode** | Auto-fade dims the controls while focus runs. Mute stays available. | `09` |

**Saved data (localStorage, no account):** `ws.settings`, `ws.sounds`, `ws.timer`, `ws.log` (days and tasks), `ws.task`, `ws.queue`, `ws.lamp`. A rebuild must read these keys, or migrate them once, so the owner keeps their settings, history and running session.

### What works

- **The timer is trustworthy.** Pure functions with tests (`src/lib/timer.ts`). It uses an end timestamp and catches up after sleep or a reload. 25 tests pass.
- **Sound is carefully mixed.** RMS and peak trimming, a perceptual master curve, fade-in, seamless loops (`src/lib/audio.ts`, `audio-mix.ts`). Recordings load lazily.
- **Calm defaults.** No ads, no account, quiet copy, reduced-motion support, keyboard use, live-region announcements.
- **The task pill and queue** are a small, useful ritual. Stats are simple and honest.

### What's weak in the code

- **`timer-app.tsx` is a 400-line god component.** It owns storage, audio, ticking, keyboard, room picking and every panel's state. A 250 ms interval re-renders the whole app while running.
- **About 2,200 lines of procedural drawing** (`code-rooms.ts` 1,183, `code-scene.ts` 1,051) exist only as a loading fallback for the photo rooms, plus 549 lines of photo masks in `hybrid-scene.ts`. That is most of the codebase, spent on art nobody sees for long.
- **Two styling systems.** Tailwind and shadcn are installed, but about 1,400 lines of hand-written CSS (`ui.css`, `panels.css`) do the real styling. Native `<select>`s and a number-input stepper look default. On a phone the "My clock" chip is clipped off the edge (`phone-08`).
- **Storage is fragile.** `useStored` shallow-merges saved objects, so new nested fields (like `minutes`) don't pick up defaults. Sound settings get patched by hand in `timer-app.tsx`. There are no schema versions.
- **Tooling gaps.** `tsc --noEmit` fails until Next generates its types (`LayoutProps`). The test script relies on a shell glob. Retired assets (`fire.mp3`, `wind.mp3`, Next starter SVGs) are still shipped.
- **Docs have drifted.** README and DESIGN.md still describe four painted rooms, `scenes.js` and night/dusk/morning themes.
- **Duplication.** "Today's focus" appears in both Settings and Stats. The preset-matching logic is written twice.

### What looks dated or off

- **The room no longer is the timer.** v1's idea was "something changes as you focus": a candle burns down, a latte empties ([README](../README.md), [PRODUCT.md](../PRODUCT.md)). The photo rooms dropped it. Today nothing in the scene shows the session. Only a thin bar does.
- **Stock-photo look.** The rooms are glossy, photoreal AI renders with busy edges. They look like wallpaper rather than a place, and every room has the same composition: desk, window, lamp.
- **A huge serif clock with a diamond colon** sits over the busiest part of the picture. UI chrome is scattered across all four corners: brand and room pill, nav bar, two status pills.
- **Hotspots are invisible.** The interactive objects can't be found unless you hover over exactly the right spot.
- **Phones get a centre crop** of 16:9 art (`phone-09`). The landmarks are gone, the room switch is hidden and the nav is four bare icons.

---

## 2. Products studied

Each product: what it is, why people come back, what they complain about. Quotes are from real users. Every claim is linked.

### Plain timers: Pomofocus, Session, Flocus

- **Pomofocus** is the default "dead simple" answer when people ask for a timer: "no sign-up, runs in browser… timer + task list" ([r/studytips](https://www.reddit.com/r/studytips/comments/1kd9hc0/best_pomodoro_timer/)). Several replies in a thread asking for a non-distracting timer just say "Pomofocus.io" or "the regular iPhone timer" ([r/pomodoro](https://www.reddit.com/r/pomodoro/comments/1oj8amq/what_do_you_use_for_pomodoro_timers_i_cant_find_a/)).
- **Session** (Mac/iOS) asks for an intention at the start of each session and records it ([r/thingsapp](https://www.reddit.com/r/thingsapp/comments/17h7f49/amazing_setup_for_things_3_session/)). A long-time ADHD user likes that you can "extend a Pomodoro Focus or a break… a five-minute-plus or… minus button" and end early without penalty ([r/ADHD](https://www.reddit.com/r/ADHD/comments/1q7bke0/another_false_dawn_or_has_this_app_hit_on/)). People complain about its subscription price ([r/macapps](https://www.reddit.com/r/macapps/comments/11745yo/request_looking_for_a_pomodoro_app_an_alternative/)).
- **Flocus** is the "aesthetic" web timer. It has themes, ambience, quotes, "a floating window feature, full-screen mode & Spotify" ([r/study](https://www.reddit.com/r/study/comments/1l0m46b/call_me_a_jeweller_cause_i_found_a_gem/)). One user moved there from YouTube study-with-me videos "because I like their themes" ([r/productivity](https://www.reddit.com/r/productivity/comments/127x49o/what_are_your_favourite_pomodoro_timer_websites/)). Its own site lists scenes, animated backdrops and your own background or YouTube link ([flocus.com](https://flocus.com/features/themes)). A university student-health blog gave it a lukewarm "Maybe" ([Flinders](https://blogs.flinders.edu.au/student-health-and-well-being/2026/03/02/learn-to-flocus-better-yes-you-read-that-right/)).

### Ambient study spaces: LifeAt, lofi.co and its clones, Noisli, myNoise, Endel

- **LifeAt** offers 1,000+ "spaces" (a video background plus sound) with a timer and to-dos. Product Hunt reviewers say the moving visuals calm them. Complaints: it's web-only, takes screen space, and lacks stats ([Product Hunt](https://www.producthunt.com/products/lifeat), [reviews p.6](https://www.producthunt.com/products/lifeat?page=6)). The recurring question is "I need my computer to do my studying… Are you just supposed to use it on a second device?" ([r/GetStudying](https://www.reddit.com/r/GetStudying/comments/z1mq8o/how_do_you_use_lifeatio/)). A teen user found it helps "so much" but that the useful parts are paywalled ([r/studytips](https://www.reddit.com/r/studytips/comments/1o7vb84/lifeat/)).
- **lofi.co** (animated scenes, a sound mixer and a timer) closed on 22 May 2024 ([Gridfiti](https://gridfiti.com/lofi-co-alternatives)). People still miss it: "i really miss the Lofi.co website" ([r/SideProject](https://www.reddit.com/r/SideProject/comments/1df09i1/tried_an_lofico_alternative_and_loved_it/)). Several people built their own replacements, calling it "my digital comfort blanket" ([r/SideProject, Melofi](https://www.reddit.com/r/SideProject/comments/1kh5y4b/i_built_a_whole_web_app_because_my_favorite_lofi/), [sakoon](https://www.reddit.com/r/SideProject/comments/1mh31hz/made_my_own_lofi_player_since_lofico_became/)), and someone re-implemented it open source ([GitHub](https://github.com/Vexcited/lofi.co)). The demand for "a cozy place with a timer" outlived the product.
- **Noisli and myNoise** are sound mixers. Users like layering sounds: "I run the rain and the coffee shop at the same time" ([r/nanowrimo](https://www.reddit.com/r/nanowrimo/comments/595lg2/noisli_ambient_sound_plus_distractionfree_text/)). myNoise is praised for depth and quality, "nothing better" ([r/productivity](https://www.reddit.com/r/productivity/comments/4k7o5o/noisli_increase_productivity_by_mixing_your_own/)), and called a "life-saver" for masking noise ([r/misophonia](https://www.reddit.com/r/misophonia/comments/ho2vhy/mynoisenet_is_my_lifesaver/)).
- **Endel** sells soundscapes that adapt to time of day and weather. Users like the idea, but one said it "very quickly feel[s] like you're listening to the same thing all the time" and another couldn't hear any difference "raining or sunny 9am or midnight" ([r/ProductivityApps](https://www.reddit.com/r/ProductivityApps/comments/1iaoxsg/endel_app_is_it_just_me/)). One reviewer rated it "focus soundscapes 7/10" ([r/adhdwomen](https://www.reddit.com/r/adhdwomen/comments/1vul10m/endel_vs_brain_fm_vs_calm_i_paid_for_all_to_see/)). **Lesson: adaptation has to be noticeable, or it reads as a static loop.**

### Study with me: YouTube, Lofi Girl, Study Together, StudyStream, Focusmate

- **YouTube study-with-me videos.** The most-upvoted reply in a 2026 thread: "I use the ones that have built-in pomodoro timer". Others mention "parallel play" and "the one w good scenarios" ([r/GetStudying](https://www.reddit.com/r/GetStudying/comments/1tb9aa7/are_you_using_the_study_with_me_videos_and_what/)). A user describes watching someone with "rain sounds… and a pomodoro… every time my brain wanted to loose focus I would look… and he would be still focused" ([r/GetStudying](https://www.reddit.com/r/GetStudying/comments/1n1s87v/do_you_consume_study_with_me_content/)). Others prefer "the vibe counts the most… where I can imagine that I am somewhere else" (Hogwarts, cottagecore) with no person in the video ([r/pomodoro](https://www.reddit.com/r/pomodoro/comments/18b8nj5/what_are_your_favourite_fantasy_or_core_pomodoro/)). Some like creators who talk during breaks ([r/GetStudying](https://www.reddit.com/r/GetStudying/comments/1lbd9j4/study_with_me_video_recommendations_where_they/)).
- **Lofi Girl.** The room is a long-running character. Fans follow small changes, like a new calendar on the shelf or her reading and then dozing ([r/LofiGirl](https://www.reddit.com/r/LofiGirl/comments/1dmrcic/when_did_lofi_girl_get_new_animations_for_the_new/)). They track the room's evolution over the years, and some prefer the simpler early art ([r/LofiGirl](https://www.reddit.com/r/LofiGirl/comments/1ncqdj7/lofi_girls_room_evolution_over_the_years/)).
- **Study Together** (Discord, camera and screen-share rooms): "I get 2X work done… accountability because of the camera" ([r/productivity](https://www.reddit.com/r/productivity/comments/neyank/study_together_server_on_discod/)). "No one's really watching you study but it's the same feeling when you study at the library" ([r/UCalgary](https://www.reddit.com/r/UCalgary/comments/101rcmy/online_study_rooms/)).
- **StudyStream**, a big always-on video room: "more helpful than the damn pomodoro technique" ([r/ADHD](https://www.reddit.com/r/ADHD/comments/xip5fx/studystream_has_been_helping_me_to_actually_study/)). The free tier's one-hour daily limit annoys people ([r/GetStudying](https://www.reddit.com/r/GetStudying/comments/1qsuf5b/alternatives_to_studystream/)).
- **Focusmate** books a 1:1 video session with a stranger: state a goal, work muted, report at the end. Users credit "a set start time which really helps with procrastination guilt" and the start and end check-ins ([r/ADHD](https://www.reddit.com/r/ADHD/comments/uocpuy/putting_in_another_vote_for_focusmate/)). The other side: "I absolutely hate that I have to be on camera… I focus more on how to look acceptable than the actual work" ([r/GetStudying](https://www.reddit.com/r/GetStudying/comments/vj47tv/i_hate_focusmate/)). A long-time user complains about rising prices and partners who break the rules ([r/productivity](https://www.reddit.com/r/productivity/comments/1ogy7zp/focusmate_is_becoming_increasingly_frustrating/)).

### Cozy focus tools that are almost games: Forest, Flora, Focus Friend, Spirit City, Rusty's Retirement, Kind Words

The owner ruled out game mechanics. I studied these for why they feel good, not for their rewards.

- **Forest.** "A beautiful implementation of pomodoro timer… For the cost of a coffee, it's changed my study quality". Tagging trees per subject gives "a pretty and informative distribution" at the end of the month ([r/forestapp](https://www.reddit.com/r/forestapp/comments/s8ar55/is_it_worth_it/)). Complaints: "how Plus is being shoved in our faces", and one user is "slowly quitting it" because avoiding screens matters more ([r/forestapp](https://www.reddit.com/r/forestapp/comments/1uv6b3m/curious_about_everyones_experience_with_forest/)). Friends' group sessions are flaky or paywalled ([r/forestapp](https://www.reddit.com/r/forestapp/comments/1q76ilr/study_partners/)).
- **Flora** is similar, with "focus with friends" sessions you can join by QR code ([r/FloraApp](https://www.reddit.com/r/FloraApp/comments/1fm4faj/focus_with_friends/)).
- **Focus Friend** (2025): a bean knits socks while you focus. "The coziest experience of a break timer I've ever enjoyed… instead of digging into your willpower, I'm giving the gift of knitting time to Bean." The top reply: "single handedly gotten me back into a reading habit" ([r/CozyGamers](https://www.reddit.com/r/CozyGamers/comments/1mx65ns/focus_friend/), [r/adhdwomen](https://www.reddit.com/r/adhdwomen/comments/1mun3hr/hank_green_has_a_cool_new_focus_app/)). **The part worth borrowing isn't the socks.** It's that something in the scene is visibly working along with you.
- **Spirit City: Lofi Sessions** (Steam, "Overwhelmingly Positive" ([Steam](https://store.steampowered.com/app/2113850/Spirit_City_Lofi_Sessions/))). Players describe it as a customizable lofi room "and move them to different spots… change the time of day… to-do list, pomodoro timer, and journal… a kind of body double" ([r/CozyGamers](https://www.reddit.com/r/CozyGamers/comments/1bzedx9/spirit_city/)). One said "the music and various ambient noises have been *amazing* for managing ADHD" ([r/CozyGamers](https://www.reddit.com/r/CozyGamers/comments/1c1q0qo/spirit_city_lofi_sessions/)). Its limits: "don't get it if you only have one monitor and the work you need to do is on the computer… I haven't really opened it back up since the first few hours of novelty" ([r/CozyGamers](https://www.reddit.com/r/CozyGamers/comments/1lvn0le/is_spirit_city_lofi_sessions_helpful_for/)). Critics also note little content ([Game8](https://game8.co/articles/reviews/spirit-city-lofi-sessions-review)).
- **Rusty's Retirement** lives in a strip at the bottom of the desktop, "perfect if you… like doing other things" ([r/CozyGamers](https://www.reddit.com/r/CozyGamers/comments/1qb4qdw/soo_i_cant_stop_playing_rustys_retirement/)). People glance at it "every now and then" on a second screen ([r/CozyGamers](https://www.reddit.com/r/CozyGamers/comments/1cdli47/rustys_retirement/)). **Lesson: ambience that shares the screen with work gets used. Ambience that needs its own screen gets abandoned.**
- **Kind Words**: a calm room where you write letters. "Even just 5 minutes in the game has a positive outcome on your mood" ([r/gaming](https://www.reddit.com/r/gaming/comments/163zod4/everyone_should_play_kind_words_on_steam/)).

### Breaks and focus styles

- In a 267-upvote thread, the top answer about breaks is "Leaving your desk is a critical part of the process". Other answers: chores against the clock, stretching, water, "looking off in the distance" ([r/productivity](https://www.reddit.com/r/productivity/comments/1d26oys/any_ideas_on_what_to_do_during_pomodoro_breaks/), [r/productivity](https://www.reddit.com/r/productivity/comments/148hiqr/what_do_you_guys_do_during_pomodoro_breaks/)).
- **Flowtime ("flowmodoro").** Count up until you naturally stop, then earn a break of about 1/5 of that time. People doing creative work find 25 minutes "breaks my flow" ([r/flowmodoro](https://www.reddit.com/r/flowmodoro/comments/1aqjsih/whats_the_benefits_of_flowmodoro_over_pomodoro/), [r/pomodoro](https://www.reddit.com/r/pomodoro/comments/p2wmre/pomodoro_and_flow/)).
- **The setup trap.** "I was spending 30+ minutes a day just MAINTAINING my system before I ever opened a textbook" (529 upvotes) ([r/studytips](https://www.reddit.com/r/studytips/comments/1rsd9ux/i_deleted_notion_anki_and_quizlet_and_my_grades/)). Another user gets "way more focused on the secondary things than the actual studying", and feels bad about logged hours ([r/GetStudying](https://www.reddit.com/r/GetStudying/comments/1iz8qkq/ive_finally_accepted_that_i_cannot_study_the/)).

---

## 3. What makes people come back

1. **Something keeps you company without watching you.** The study-with-me videos, Study Together and Spirit City all work as "parallel play" or a body double. The camera helps some people and makes others anxious (Focusmate). Calm presence beats being watched.
2. **The place, not the feature list.** People name their favourite *spaces* (LifeAt, fantasy study-with-me videos) and miss lofi.co as a "comfort blanket". The scene is the product, as long as it feels like somewhere.
3. **Visible work-in-progress.** Forest's growing tree and Focus Friend's knitting bean show the session *as* something happening, not as a number. Users like the feeling and are tired of the reward economies (Forest Plus pop-ups).
4. **It has to share the screen with the work.** This is the most common complaint about ambient apps (LifeAt, Spirit City). It's also the reason Rusty's Retirement and Flocus's floating window get praise.
5. **A tiny start and end ritual.** Focusmate's goal and report, and Session's intention, help people start and close a session. Keep it to one line.
6. **Flexibility without guilt.** ±5 minutes, ending early, flowtime. Rigid 25-minute blocks frustrate deep or creative work.
7. **Real breaks.** People want permission and a nudge to stand up and leave the screen, not more content to look at.
8. **What drives people away:** paywalls and upsells, setup and maintenance time, too much UI, novelty wearing off ("first few hours"), sound that feels static (Endel), and anxiety from being on camera or counting hours.

---

## 4. Keep, skip, gap

**Keep (already ours, or borrow the pattern)**

- The end-timestamp timer, session survival, the tab-title countdown and the chime. Users trust it (Pomofocus-level reliability).
- A layered sound mixer with good loops and presets (Noisli, myNoise). Ours is already better mixed than most.
- The task pill, as a one-line intention (Session, Focusmate).
- Simple, honest stats with per-day history. A distribution by task or subject is nice (Forest), never a score.
- No account, no ads, no paywall. These are the reasons people leave Forest, LifeAt and StudyStream.
- Calm motion and reduced motion.

**Skip**

- Coins, unlocks, pets, quests, streak pressure (owner's rule; also the source of "gamification wears off").
- 1,000-scene libraries (LifeAt). A few rooms made with care beat many stock backgrounds.
- Cameras, chat and stranger matching (Focusmate's anxiety, StudyStream's moderation).
- App and site blocking. A browser tab can't do it well, and it isn't what this app is for.
- Dashboards, calendars, notes editors and other "productivity suite" creep (the setup trap).

**Gaps (things nobody does well, for us to own)**

- **A room that marks time passing, softly, across a session.** Lofi Girl changes over years and Focus Friend knits, but no ambient timer makes the scene itself the clock. Nook v1 did, and the photo rooms lost it.
- **Ambience that lives beside your work.** A small always-on-top window with the room and the time.
- **Breaks that pull you away from the screen,** with the room itself showing "rest" instead of a pop-up.
- **Rooms you can touch:** open the window, light the kettle, draw the curtain. Spirit City lets you move a character; nobody makes the objects themselves interactive.

---

## 5. Ideas for us

Effort: **S** about a day, **M** a few days, **L** a week or more. Backend: **none** means everything stays in the browser.

| # | Idea | Where it comes from | Effort | Backend / accounts |
| --- | --- | --- | --- | --- |
| 1 | **The room keeps time.** Over a focus block the scene moves on: light shifts, a candle burns, tea cools, rain eases near the end. A break visibly relaxes the room (lamp on, window open). The number stays as a backup. | Nook v1 (README); Focus Friend's knitting bean; Forest's tree | L (art) / M (code) | none |
| 2 | **Desk window.** A small always-on-top window (Document Picture-in-Picture) with a crop of the room, the time and pause. Falls back to the tab title where it isn't supported. | Single-monitor complaints about LifeAt and Spirit City; Flocus floating window; Rusty's Retirement | M | none |
| 3 | **Begin and end ritual.** Before: "What will be done when the bell rings?" (the task pill, one line). After: a 5-second check-in (done / part / not yet) and an optional note, saved with the session. | Focusmate goal and report; Session intention | S | none |
| 4 | **Breaks that send you away.** The break dims the room and shows one gentle suggestion (water, stretch, look far away, open a window). The sound changes to "outside". A soft cue calls you back. | r/productivity break threads; Focusmate's set start time | S | none |
| 5 | **Flexible time.** +5 / −5 while running; end early with honest credit; an optional flow mode that counts up and earns a break of about 1/5. | Session (ADHD user); Flowmodoro | S–M | none |
| 6 | **Touchable rooms.** Visible, tactile objects (with a hover glow and a label) that change both the scene and the sound: lamp, window (rain gets louder), kettle (steam and a whistle on breaks), curtain, record player (music on or off). | Spirit City (move things, time of day); our hidden hotspots; Noisli layering | M | none |
| 7 | **Sound that evolves.** The mix drifts gently over a session (rain swells and fades, a far train passes) and settles in the last minute as a pre-cue, so it never feels like a static loop. | Endel critique ("same thing all the time"); study-with-me break cues | M | none |
| 8 | **Day page.** Today as a strip: each session with its intention and outcome, total time, and one line for "where I'll start tomorrow", shown when you open the app the next day. | Forest's per-tag distribution; Spirit City's journal; Session analytics | M | none (sync would need accounts) |
| 9 | **A note to tomorrow.** At the end of the last session, write a short note that greets you next time ("You left off at question 4"). | Kind Words (calm letters), solo version | S | none |
| 10 | **Lit windows.** Your room looks across at a street or courtyard. Each lit window is a real person focusing right now, anonymous: no camera, no chat. | Study Together and StudyStream ("same feeling as the library"); Focusmate camera anxiety | L | **backend** (realtime presence); no accounts |
| 11 | **Study with a friend by link.** Share a link; both of you see the same timer and room, start together and see each other's one-line intention. | Flora and Forest group planting; Focusmate pairing | M–L | **backend** (realtime room); no accounts (link code) |
| 12 | **Real outside.** Optionally match the room's weather and light to your local weather and clock. "My clock" already exists. | Endel (weather and time adaptation); WindowSwap "great as a 'live' background" ([r/InternetIsBeautiful](https://www.reddit.com/r/InternetIsBeautiful/comments/jx4jxn/this_website_lets_you_look_through_a_random/)) | M | third-party weather API; no accounts |

---

## 6. Three directions

Each is one idea the whole app hangs on, not a feature list. All three keep the current timer, sound and stats underneath.

### A. The Living Room: the room is the clock again

One handmade, painted room per place (fewer rooms, each richer). Over a focus session the room moves through a small story: the light deepens, the candle burns down, the kettle cools, the rain thins. A break relaxes it: the lamp comes on, the window opens, the sound turns to "outside". Objects are visible and touchable, and each one changes the scene and the mix together. The clock gets smaller and quieter, because the room carries the state.
*Ideas 1, 6, 7 and 4.* Solo, no backend. **Risk:** art cost. Each room needs several aligned states (or one scene with drawn and animated layers), not a single photo.

### B. The Desk Companion: useful first, beside your work

Nook as a calm partner that fits next to whatever you're studying. It opens to a one-line intention, then shrinks into a small always-on-top window with the room and the time. It ends with a five-second check-in and a break that sends you away from the screen. The day page collects the sessions, and a note to tomorrow closes the day. The room is a vignette, not wallpaper.
*Ideas 2, 3, 4, 5, 8 and 9.* Solo, no backend. **Risk:** Document Picture-in-Picture is Chrome and Edge only (Firefox recent, no Safari). It must degrade cleanly.

### C. Lit Windows: quiet company

Your room faces a street at night. The lit windows across the way are other people focusing right now, anonymous, with no faces and no chat. You can send a friend a link and share a session: same timer, same room, each person's one-line intention visible. It gives the library feeling without a camera.
*Ideas 10, 11 and 3, on top of A's room.* **Needs a realtime backend.** Accounts are not required (anonymous presence, link codes), but it needs moderation thinking even without chat, and it is the opposite of "tuned for one person".

**My recommendation: A as the core, with B's ritual and desk window (ideas 2–5) built in. C stays a later option.** A answers the owner's actual complaint ("the scenes don't look nice or creative enough") and restores what made Nook different. B's pieces fix the most common reason people abandon ambient apps (they can't share the screen with the work) and are cheap. C only makes sense if the owner wants social, and it adds a backend to run.

---

## 7. Tech options

| Option | For | Against | Pick |
| --- | --- | --- | --- |
| **Keep Next.js 16 + React 19 + Tailwind 4 + shadcn (Base UI), static, on Vercel** | Already in place and deployed. The owner's skills (shadcn, vercel-react-best-practices) assume it. Nothing in A or B needs a server. | Next is more than a static app needs. | **Yes.** No clear reason to change. |
| Vite + React SPA | Lighter and simpler for a client-only app. | Rewrites the build and deploy, and the owner's workflow is set up around Next. | No |
| **Scene rendering: Canvas 2D (today)** | Works. It already runs overlays (rain, snow, steam) at a 30 fps cap and pauses in hidden tabs. | Hand-coded effects are a lot of code (about 2,200 lines of fallback today). | **Keep Canvas 2D for effects**, and drop the procedural fallback rooms (use a blurred still while loading). |
| Layered art (several aligned PNG/WebP layers with CSS/Canvas transitions) | Makes direction A possible: each object or light is its own layer that fades between states. | Needs art made in layers (Gemini prompts in `docs/`, as the new-app skill asks). | Pick if A is chosen |
| WebGL (e.g. [PixiJS](https://pixijs.com/)) | Shaders for light and water. | New dependency and more complexity than calm scenes need. | Not now |
| **[Document Picture-in-Picture](https://developer.mozilla.org/docs/Web/API/Document_Picture-in-Picture_API)** for the desk window | An always-on-top window with any HTML. Chrome and Edge 116+ ([Chrome docs](https://developer.chrome.com/docs/web-platform/document-picture-in-picture)). | Limited availability: no Safari ([web-features](https://web-platform-dx.github.io/web-features-explorer/features/document-picture-in-picture/)). | Use behind feature detection if B's window is in |
| **[Web Audio API](https://developer.mozilla.org/docs/Web/API/Web_Audio_API)** (today) | Mixing, fades and evolving layers already work. | — | Keep |
| Realtime backend for C (e.g. [Supabase Realtime](https://supabase.com/docs/guides/realtime), [PartyKit](https://www.partykit.io/)) | Presence and shared rooms without accounts. | Something to run, pay for and moderate. | Only if C is chosen |
| **Storage:** localStorage with one versioned schema and a one-time migration from the `ws.*` keys | Keeps the owner's data. Fixes the shallow-merge bug. | — | Yes |

---

## 8. Sources

User opinions (Reddit, via search results)

- Study with me: [r/GetStudying 2026](https://www.reddit.com/r/GetStudying/comments/1tb9aa7/are_you_using_the_study_with_me_videos_and_what/) · [r/GetStudying 2025](https://www.reddit.com/r/GetStudying/comments/1n1s87v/do_you_consume_study_with_me_content/) · [r/pomodoro fantasy videos](https://www.reddit.com/r/pomodoro/comments/18b8nj5/what_are_your_favourite_fantasy_or_core_pomodoro/) · [r/GetStudying talk on breaks](https://www.reddit.com/r/GetStudying/comments/1lbd9j4/study_with_me_video_recommendations_where_they/) · [r/studytips peer pressure](https://www.reddit.com/r/studytips/comments/1qkp0s9/study_with_me_videos_arent_magic_theyre/)
- Lofi Girl: [new animations](https://www.reddit.com/r/LofiGirl/comments/1dmrcic/when_did_lofi_girl_get_new_animations_for_the_new/) · [room evolution](https://www.reddit.com/r/LofiGirl/comments/1ncqdj7/lofi_girls_room_evolution_over_the_years/)
- Study Together / StudyStream: [r/productivity](https://www.reddit.com/r/productivity/comments/neyank/study_together_server_on_discod/) · [r/UCalgary](https://www.reddit.com/r/UCalgary/comments/101rcmy/online_study_rooms/) · [r/ADHD StudyStream](https://www.reddit.com/r/ADHD/comments/xip5fx/studystream_has_been_helping_me_to_actually_study/) · [r/GetStudying alternatives](https://www.reddit.com/r/GetStudying/comments/1qsuf5b/alternatives_to_studystream/)
- Focusmate: [vote for](https://www.reddit.com/r/ADHD/comments/uocpuy/putting_in_another_vote_for_focusmate/) · [I hate Focusmate](https://www.reddit.com/r/GetStudying/comments/vj47tv/i_hate_focusmate/) · [frustrations](https://www.reddit.com/r/productivity/comments/1ogy7zp/focusmate_is_becoming_increasingly_frustrating/) · [does it help](https://www.reddit.com/r/ADHD/comments/1sbwp9f/did_anyone_try_the_focusmate_platform_did_it/)
- Forest / Flora: [is it worth it](https://www.reddit.com/r/forestapp/comments/s8ar55/is_it_worth_it/) · [experiences](https://www.reddit.com/r/forestapp/comments/1uv6b3m/curious_about_everyones_experience_with_forest/) · [does it help](https://www.reddit.com/r/forestapp/comments/1vo0eyr/does_forest_actually_help_with_studying/) · [study partners](https://www.reddit.com/r/forestapp/comments/1q76ilr/study_partners/) · [Flora friends](https://www.reddit.com/r/FloraApp/comments/1fm4faj/focus_with_friends/)
- Focus Friend: [r/CozyGamers](https://www.reddit.com/r/CozyGamers/comments/1mx65ns/focus_friend/) · [r/adhdwomen](https://www.reddit.com/r/adhdwomen/comments/1mun3hr/hank_green_has_a_cool_new_focus_app/) · [vs Forest](https://www.reddit.com/r/FocusFriendApp/comments/1x4ev94/how_good_is_this_app_compared_to_forest/)
- Spirit City: [helpful?](https://www.reddit.com/r/CozyGamers/comments/1lvn0le/is_spirit_city_lofi_sessions_helpful_for/) · [should I get it](https://www.reddit.com/r/CozyGamers/comments/1f24ewj/should_i_get_spirit_city_lofi_sessions/) · [ADHD praise](https://www.reddit.com/r/CozyGamers/comments/1c1q0qo/spirit_city_lofi_sessions/) · [what is it](https://www.reddit.com/r/CozyGamers/comments/1bzedx9/spirit_city/)
- Rusty's Retirement: [1](https://www.reddit.com/r/CozyGamers/comments/1cdli47/rustys_retirement/) · [2](https://www.reddit.com/r/CozyGamers/comments/1qb4qdw/soo_i_cant_stop_playing_rustys_retirement/)
- Kind Words: [r/gaming](https://www.reddit.com/r/gaming/comments/163zod4/everyone_should_play_kind_words_on_steam/)
- LifeAt: [r/GetStudying](https://www.reddit.com/r/GetStudying/comments/z1mq8o/how_do_you_use_lifeatio/) · [r/studytips](https://www.reddit.com/r/studytips/comments/1o7vb84/lifeat/) · [r/study spaces](https://www.reddit.com/r/study/comments/18gsoea/what_are_your_favorite_lifeatio_spaces/)
- lofi.co: [miss it](https://www.reddit.com/r/SideProject/comments/1df09i1/tried_an_lofico_alternative_and_loved_it/) · [Melofi](https://www.reddit.com/r/SideProject/comments/1kh5y4b/i_built_a_whole_web_app_because_my_favorite_lofi/) · [sakoon](https://www.reddit.com/r/SideProject/comments/1mh31hz/made_my_own_lofi_player_since_lofico_became/)
- Timers: [best timer](https://www.reddit.com/r/studytips/comments/1kd9hc0/best_pomodoro_timer/) · [non-distracting](https://www.reddit.com/r/pomodoro/comments/1oj8amq/what_do_you_use_for_pomodoro_timers_i_cant_find_a/) · [favourite sites](https://www.reddit.com/r/productivity/comments/127x49o/what_are_your_favourite_pomodoro_timer_websites/) · [Flocus gem](https://www.reddit.com/r/study/comments/1l0m46b/call_me_a_jeweller_cause_i_found_a_gem/) · [Session ADHD](https://www.reddit.com/r/ADHD/comments/1q7bke0/another_false_dawn_or_has_this_app_hit_on/) · [Session + Things](https://www.reddit.com/r/thingsapp/comments/17h7f49/amazing_setup_for_things_3_session/) · [Session alternative](https://www.reddit.com/r/macapps/comments/11745yo/request_looking_for_a_pomodoro_app_an_alternative/)
- Sound: [Noisli](https://www.reddit.com/r/productivity/comments/4k7o5o/noisli_increase_productivity_by_mixing_your_own/) · [Noisli layering](https://www.reddit.com/r/nanowrimo/comments/595lg2/noisli_ambient_sound_plus_distractionfree_text/) · [myNoise](https://www.reddit.com/r/misophonia/comments/ho2vhy/mynoisenet_is_my_lifesaver/) · [Endel stale](https://www.reddit.com/r/ProductivityApps/comments/1iaoxsg/endel_app_is_it_just_me/) · [Endel vs Brain.fm](https://www.reddit.com/r/adhdwomen/comments/1vul10m/endel_vs_brain_fm_vs_calm_i_paid_for_all_to_see/)
- Breaks and flow: [breaks at desk](https://www.reddit.com/r/productivity/comments/1d26oys/any_ideas_on_what_to_do_during_pomodoro_breaks/) · [breaks 2023](https://www.reddit.com/r/productivity/comments/148hiqr/what_do_you_guys_do_during_pomodoro_breaks/) · [flowmodoro](https://www.reddit.com/r/flowmodoro/comments/1aqjsih/whats_the_benefits_of_flowmodoro_over_pomodoro/) · [pomodoro and flow](https://www.reddit.com/r/pomodoro/comments/p2wmre/pomodoro_and_flow/)
- Setup trap: [deleted Notion](https://www.reddit.com/r/studytips/comments/1rsd9ux/i_deleted_notion_anki_and_quizlet_and_my_grades/) · [can't study the aesthetic way](https://www.reddit.com/r/GetStudying/comments/1iz8qkq/ive_finally_accepted_that_i_cannot_study_the/)
- WindowSwap: [r/InternetIsBeautiful](https://www.reddit.com/r/InternetIsBeautiful/comments/jx4jxn/this_website_lets_you_look_through_a_random/)

Reviews, stores and other pages

- [LifeAt on Product Hunt](https://www.producthunt.com/products/lifeat) · [reviews p.6](https://www.producthunt.com/products/lifeat?page=6)
- [Spirit City on Steam](https://store.steampowered.com/app/2113850/Spirit_City_Lofi_Sessions/) · [Game8 review](https://game8.co/articles/reviews/spirit-city-lofi-sessions-review)
- [Flocus themes](https://flocus.com/features/themes) · [Flinders student blog on Flocus](https://blogs.flinders.edu.au/student-health-and-well-being/2026/03/02/learn-to-flocus-better-yes-you-read-that-right/)
- [lofi.co closure (Gridfiti)](https://gridfiti.com/lofi-co-alternatives) · [lofi.co re-implementation](https://github.com/Vexcited/lofi.co)
- [Document Picture-in-Picture (MDN)](https://developer.mozilla.org/docs/Web/API/Document_Picture-in-Picture_API) · [Chrome docs](https://developer.chrome.com/docs/web-platform/document-picture-in-picture) · [web-features status](https://web-platform-dx.github.io/web-features-explorer/features/document-picture-in-picture/)
- [Web Audio API (MDN)](https://developer.mozilla.org/docs/Web/API/Web_Audio_API) · [PixiJS](https://pixijs.com/) · [Supabase Realtime](https://supabase.com/docs/guides/realtime) · [PartyKit](https://www.partykit.io/)
