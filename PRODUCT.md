# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js 16 (App Router) + Tailwind CSS v4 + shadcn/ui on Base UI, lucide icons. Proposed by Claude and approved by the user. No backend. Deploy target undecided (likely a static-friendly host such as Vercel).

## Users

Primary user: the owner, a student studying at a desk at night on a laptop or desktop. Secondary: their friends, other students who open a shared link. Each person uses it alone in their own browser; there is no shared room.

The job: get into a focus session in one click, stay in it without fiddling, and take real breaks, with sound that makes the desk feel like a cozy place to be.

The user left time-of-day breadth to Claude ("surprise me"): night is the primary scene, other times are welcome as themes.

## Product Purpose

Nook is a pomodoro study timer that is also a place: a set of cozy rooms (a rainy study, a Christmas cabin, a café, a forest cabin). In each room something changes as you focus, so the timer and the ambience are one thing and the user does not need a timer tab plus a music tab.

Success: the user starts a session without thinking, trusts the time it shows, and comes back because it feels good to sit there.

## Positioning

Comparable tools split in two: plain, reliable timers (Pomofocus) and atmospheric study spaces (Flocus, LifeAt) that often bolt a timer onto a background and a stream. Nook makes the scene itself the timer: in each room something burns down, lights up, empties or grows over the focus session, and the room relaxes for breaks. Ambient sound is generated in the browser, so it works offline, with no ads, licensing, or stream to buffer.

## Operating Context

- Used alongside study work in another window or on paper; often in a background tab while the user reads or writes.
- Sessions: focus, short break, long break, with a configurable number of rounds before a long break.
- Headphones or speakers at night; volume matters.
- Keyboard use is common (space to start/pause).
- Shared by link with friends; each visitor keeps their own settings.

## Capabilities and Constraints

Confirmed:
- Timer counts against the real clock (end timestamp), so it stays accurate in background tabs and resumes after a reload or accidental tab close.
- End of session: soft chime, optional browser notification, countdown shown in the tab title.
- One-click start/pause, space bar shortcut, clearly labelled controls.
- A one-line "What are you working on?" for each focus session.
- Sound mixer of browser-generated ambience (rain, fire, café murmur, brown noise, soft lo-fi pad) with per-sound volume; optional own audio files or a YouTube/Spotify link.
- Focus mode hides settings and the mixer while a session runs.
- Settings drawer: durations, rounds before long break, auto-start, sound presets, theme, chime. Saved in the browser (localStorage).
- Code-level customization: one config file for defaults, one theme file for colors.
- A small row of candles burned today; no deeper statistics.

Out of scope for v1: accounts, sync between devices, analytics dashboards, paywalls, co-working rooms, heavy gamification, installable PWA.

Terminology: a "room" is a scene the user picks in Settings; each room has its own timer object (candle, tree lights, latte, sprout) and its own sound mix.

## Brand Commitments

Name: Nook (renamed from the working name Window Seat on 2026-11-28 at the user's request: one short, simple word). Voice: calm, warm, brief. No exclamation marks or productivity hype.

## Evidence on Hand

No users, testimonials, metrics, or press yet. Do not fabricate any. No music or audio assets; all built-in sound is generated in code.

## Product Principles

1. The scene is the interface. Time, state, and breaks read from the room first, with text as the precise backup.
2. Trust the clock. Accuracy and session survival beat any visual effect.
3. Nothing to fiddle with mid-focus. Customization lives before and between sessions.
4. Calm by default. Sound fades in, motion is slow, nothing startles.
5. Own it. Every default is one setting or one file away from changing.

## Accessibility & Inclusion

Delegated to Claude by the user:
- Respect `prefers-reduced-motion`; candle flicker and rain also have an in-app off switch.
- Audio never starts loud: fades in from silence, and starts only after a user action.
- Full keyboard operation with visible focus; the timer state is announced politely to screen readers.
- Text and controls meet WCAG 2.2 AA contrast against the dark scene.
- Works at phone width without horizontal scroll.
