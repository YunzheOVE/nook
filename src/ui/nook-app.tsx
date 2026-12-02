"use client";
// The main screen at / (PLAN §2, M1): the room, the glass timer bar, the nav, and the things
// around them: completion, tab title, chime, notifications, keys, fade on idle. The one fade
// timer here drives both the controls and the room's object markers.
import { useCallback, useEffect, useRef, useState } from "react";
import { chime } from "@/audio/chime";
import { DEFAULT_SETTINGS } from "@/core/schema";
import { MODE_LABELS, finishedText, tabTitle } from "@/core/shell";
import { freshSession, isExpired, pause, start } from "@/core/timer";
import { act, currentRoom, onComplete, sessionStore, settingsStore, useSession, useSettings } from "@/store/nook";
import { muteStore, useMuted } from "@/store/sounds";
import { ROOM_NAMES } from "@/rooms/index";
import { RoomView } from "@/rooms/view";
import { NoteGreeting } from "./note-greeting";
import { Notices } from "./notices";
import { RitualCard } from "./ritual-card";
import { SoundHost } from "./sound-host";
import { TimerBar } from "./timer-bar";
import { TopBar } from "./top-bar";

const FADE_AFTER_MS = 3000;
const PLACEHOLDER = freshSession(DEFAULT_SETTINGS, "s0-1");

export function NookApp() {
  const stored = useSession();
  const storedSettings = useSettings();
  const ready = stored !== null && storedSettings !== null;
  const session = stored ?? PLACEHOLDER;
  const settings = storedSettings ?? DEFAULT_SETTINGS;
  const isMuted = useMuted();
  const [announce, setAnnounce] = useState("");
  const away = useAway(ready && session.status === "running" && session.mode === "focus" && settings.fadeWhileFocusing);

  // The tick: completes an ended session (also right after load) and keeps the tab title.
  useEffect(() => {
    if (!ready) return;
    const tick = () => {
      const t = sessionStore.get();
      if (isExpired(t, Date.now())) act();
      document.title = tabTitle(sessionStore.get(), Date.now());
    };
    act(); // a session that ended while the page was closed completes at its end time
    tick();
    const id = window.setInterval(tick, 250);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [ready]);

  // What this tab does when it completes a session: say so, ring if the audio clock didn't, notify.
  useEffect(
    () =>
      onComplete((c) => {
        const text = finishedText(c.mode);
        setAnnounce(text);
        if (!muteStore.get()) chime.now(c.id, settingsStore.get().chime);
        const s = settingsStore.get();
        if (s.notifications && "Notification" in window && Notification.permission === "granted" && document.hidden) {
          try {
            new Notification("Nook", { body: text, silent: true, tag: c.id });
          } catch {
            // some browsers only allow notifications from a service worker
          }
        }
      }),
    [],
  );

  // The chime is scheduled on the audio clock for the running session's end.
  useEffect(() => {
    if (!ready) return;
    if (session.status === "running" && session.endsAt !== null && !isMuted) chime.schedule(session.id, session.endsAt, settings.chime);
    else chime.cancel();
  }, [ready, session.id, session.status, session.endsAt, isMuted, settings.chime]);

  const toggle = useCallback(() => {
    const t = sessionStore.get();
    if (t.status === "running" && !isExpired(t, Date.now())) {
      act((x, at) => pause(x, at));
      setAnnounce("Paused.");
      return;
    }
    chime.unlock(); // inside the click: browsers only start audio from one
    const s = settingsStore.get();
    if (s.notifications && "Notification" in window && Notification.permission === "default") void Notification.requestPermission();
    const done = act((x, at) => (x.status === "running" ? x : start(x, at)));
    const after = sessionStore.get();
    setAnnounce(done.length ? finishedText(done[0].mode) : `${MODE_LABELS[after.mode]} started.`);
  }, []);

  const toggleMute = useCallback(() => {
    chime.unlock();
    muteStore.set(!muteStore.get());
  }, []);
  const fullscreen = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.().catch(() => {});
  }, []);

  // Space, M, F (PLAN §2.4), never while typing or when a control has the key.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const el = e.target as HTMLElement | null;
      if (el?.closest("input, textarea, select, [contenteditable=true], [role=menu], [role=dialog]")) return;
      const k = e.key.toLowerCase();
      if (e.key === " ") {
        if (el?.closest("button, a, [role=button], [role=menuitem]")) return;
        e.preventDefault();
        toggle();
      } else if (k === "m") toggleMute();
      else if (k === "f") fullscreen();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle, toggleMute, fullscreen]);

  const roomName = ready ? ROOM_NAMES[currentRoom()] : ROOM_NAMES.cabin;
  return (
    <main className="fixed inset-0 overflow-hidden" data-status={session.status} data-mode={session.mode}>
      <RoomView away={away} />
      {ready && <SoundHost session={session} settings={settings} ready={ready} />}
      <TopBar roomName={roomName} muted={isMuted} onMute={toggleMute} onFullscreen={fullscreen} away={away} />
      {ready && <RitualCard key={session.checkIn?.recordId ?? "break"} session={session} settings={settings} />}
      {ready && <NoteGreeting session={session} />}
      {ready && <Notices session={session} />}
      <TimerBar session={session} settings={settings} ready={ready} onToggle={toggle} />
      <p className="sr-only" aria-live="polite" role="status">
        {announce}
      </p>
    </main>
  );
}

/** True after a few quiet seconds while `active`; any pointer, key or focus brings controls back. */
function useAway(active: boolean) {
  const [away, setAway] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => {
    const wake = () => {
      setAway(false);
      window.clearTimeout(timer.current);
      if (active) timer.current = window.setTimeout(() => setAway(true), FADE_AFTER_MS);
    };
    wake();
    const events = ["pointermove", "pointerdown", "keydown", "focusin"] as const;
    events.forEach((e) => window.addEventListener(e, wake, { passive: true }));
    return () => {
      window.clearTimeout(timer.current);
      events.forEach((e) => window.removeEventListener(e, wake));
    };
  }, [active]);
  return active && away;
}

