# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js 16 (App Router) + Tailwind CSS v4 + shadcn/ui on Base UI, lucide icons. The room is drawn on a canvas in code; sound runs on Web Audio. No backend. Deployed as a static-friendly app on Vercel.

## Users

Primary user: the owner, a student studying at a desk at night on a laptop or desktop. Secondary: their friends, other students who open a shared link. Each person uses it alone in their own browser; there is no shared room.

The job: get into a focus session in one click, stay in it without fiddling, and take real breaks, with sound that makes the desk feel like a cozy place to be.

The user left time-of-day breadth to Claude ("surprise me"): night is the primary scene, other times are welcome as themes.

## Product Purpose

Nook is a pomodoro study timer that is also a place: the Snow Cabin, a linocut-print room at `/`. Over a focus the stove burns down to embers, dusk turns to night, the moon rises and the snow drifts in; a break warms the fire, glows the lantern low and boils the kettle. The timer and the ambience are one thing, so the user does not need a timer tab plus a music tab. More rooms may follow later, each as a room of its own; the cabin is the only one today.

Success: the user starts a session without thinking, trusts the time it shows, and comes back because it feels good to sit there.

## Positioning

Comparable tools split in two: plain, reliable timers (Pomofocus) and atmospheric study spaces (Flocus, LifeAt) that often bolt a timer onto a background and a stream. Nook makes the scene itself the timer: the cabin's fire, light and snow follow the focus session, and the room relaxes for breaks. Ambient sound is mixed in the browser, with no ads or stream to buffer.

## Operating Context

- Used alongside study work in another window or on paper; often in a background tab while the user reads or writes.
- Sessions: focus, short break, long break, with a configurable number of rounds before a long break.
- Headphones or speakers at night; volume matters.
- Keyboard use is common (space to start/pause).
- Shared by link with friends; each visitor keeps their own settings.

## Capabilities and Constraints

Built:
- The timer counts against the real clock (an end time), so it stays accurate in background tabs, resumes after a reload or an accidental tab close, and agrees across tabs.
- One glass timer bar: clock, mode menu with round dots, −5 / Start / +5, Restart and Skip. Space starts and pauses, M mutes, F goes full screen.
- An intention line ("Focus task…") in the bar, editable at any time, and a Tasks sheet in the nav with the full list: this focus, the queue of next tasks (add, reorder, bring one up, remove) and what got done today. The first task added while this focus is blank becomes this focus at once.
- After a focus, a check-in card ("How did it go?": Done, Partly, Not yet, an optional note) beside the break card, which suggests something to do away from the desk.
- End of session: soft chime, optional browser notification, countdown in the tab title.
- The room's stove, lantern and window can be touched (click, tap or keyboard marker), and the sound follows them.
- Decor offers three presets (Hearth, Alcove, Nordic), individual furniture and wall choices, and a companion picker. The cabin updates as each choice is made.
- A cat, dog, or owl keeps you company through focus and breaks. Petting it gives a small visual and sound response. The companion can be turned off in Decor.
- Tasks, Sounds, Day, and Settings open in matching bottom panels. Decor uses a short tray to keep more of the room in view.
- Sounds: fire, wind, rain, lo-fi and soft noise with per-channel volume and presets, plus the user's own file or a YouTube or Spotify link.
- Day: today's sessions with their intentions and answers, finished tasks, the week as bars, and a note to tomorrow that greets the user the next day.
- Settings, in three tabs (Timer, Session, Alerts): durations, rounds before a long break, auto-start, fade while focusing, check-in, break suggestions, chime, notifications, Calm motion. Everything is saved in the browser under `nook:*` keys; data from the earlier version (`ws.*`) is migrated once and left untouched.
- Controls fade while a focus runs and come back on any input.

Out of scope for v1: accounts, sync between devices, analytics dashboards, paywalls, co-working rooms, heavy gamification, installable PWA.

The room is the scene that keeps time. In the Snow Cabin, its interactive objects are the stove, lantern, window, and optional companion. A check-in is the question after a focus.

## Brand Commitments

Name: Nook (renamed from the working name Window Seat on 2026-11-28 at the user's request: one short, simple word). Voice: calm, warm, brief. No exclamation marks or productivity hype.

## Evidence on Hand

No users, testimonials, metrics, or press yet. Do not fabricate any. Sound sources and their licences are listed in `docs/sound-credits.md`.

## Product Principles

1. The scene is the interface. Time, state, and breaks read from the room first, with text as the precise backup.
2. Trust the clock. Accuracy and session survival beat any visual effect.
3. Nothing to fiddle with mid-focus. Customization lives before and between sessions.
4. Calm by default. Sound fades in, motion is slow, nothing startles.
5. Own it. Every default is one setting or one file away from changing.

## Accessibility & Inclusion

Delegated to Claude by the user:
- Respect `prefers-reduced-motion`; Calm motion in Settings also stills the room's moving layers (the story still moves).
- Audio never starts loud: fades in from silence, and starts only after a user action.
- Full keyboard operation with visible focus; the timer state is announced politely to screen readers.
- Text and controls meet WCAG 2.2 AA contrast against the dark scene.
- Works at phone width without horizontal scroll.
