"use client";
// Drives the audio engine from the session and the room (owned by sounds-panel; the engine is
// sound-core's, PLAN §3, M5). It tells the engine what's happening whenever that changes (and
// once a second while a session runs, for the story curves), unlocks audio on the first click
// or key, and shows the YouTube or Spotify player in the corner.
import { useEffect, useRef, useSyncExternalStore } from "react";
import type { Session, Settings } from "@/core/schema";
import { currentRoom } from "@/store/nook";
import { objectsIn, useObjects } from "@/store/objects";
import { audioStatusStore, reportLinkFailure, resumeAudio, syncSound, useLoadState, useMusicEmbed, useMuted } from "@/store/sounds";

const NONE: Readonly<Record<string, boolean>> = {};

// ---- whether the Sounds panel is open: sound plays while you tune it (PLAN §2.3) ----

let panelOpen = false;
const panelListeners = new Set<() => void>();
export const panelOpenStore = {
  get: () => panelOpen,
  set(v: boolean) {
    panelOpen = v;
    panelListeners.forEach((l) => l());
  },
  subscribe(l: () => void) {
    panelListeners.add(l);
    return () => panelListeners.delete(l);
  },
};
const usePanelOpen = () => useSyncExternalStore(panelOpenStore.subscribe, panelOpenStore.get, () => false);

export function SoundHost({ session, settings, ready }: { session: Session; settings: Settings; ready: boolean }) {
  const muted = useMuted();
  const objects = useObjects();
  const preview = usePanelOpen();
  const room = currentRoom();
  const roomObjects = objects ? objectsIn(objects, room) : NONE;

  // Tell the engine on every change, and tick while running so the story curves move.
  // `preview`: the panel is open, so the mix plays while you tune it.
  useEffect(() => {
    if (!ready) return;
    const sync = () => syncSound({ session, settings, room, objects: { ...roomObjects }, muted, now: Date.now(), preview });
    sync();
    if (session.status !== "running") return;
    const id = window.setInterval(sync, 1000);
    return () => window.clearInterval(id);
  }, [ready, session, settings, room, roomObjects, muted, preview]);

  // Browsers only start audio from a click or key: the first one after a load (or a reload
  // mid-focus, "Tap to resume sound") unlocks it, wherever it lands.
  useEffect(() => {
    // The chip handles its own clicks: resuming here first would re-render it as "Sound on"
    // before its handler runs, and the tap would mute.
    const unlock = (e: Event) => {
      if ((e.target as Element | null)?.closest?.("[data-geo=sound]")) return;
      if (audioStatusStore.get() === "locked") resumeAudio();
    };
    window.addEventListener("click", unlock, true);
    window.addEventListener("keydown", unlock, true);
    return () => {
      window.removeEventListener("click", unlock, true);
      window.removeEventListener("keydown", unlock, true);
    };
  }, []);

  return <Player />;
}

/** YouTube only reports errors to a page that asks for its events (enablejsapi + "listening"). */
const withEvents = (src: string) => (/youtube/.test(src) ? `${src}${src.includes("?") ? "&" : "?"}enablejsapi=1&autoplay=1` : src);

/**
 * The link's own player, floating bottom right over the room (above the bar on phones). It's
 * there while the mix is heard; a provider error ("video unavailable", "can't be embedded")
 * goes to the store, and the panel offers Retry.
 */
function Player() {
  const { src, revision, enabled } = useMusicEmbed();
  const { failed } = useLoadState();
  const frame = useRef<HTMLIFrameElement>(null);
  const show = !!src && enabled && !failed.includes("link");

  useEffect(() => {
    if (!show || !src) return;
    const onMessage = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow || typeof e.data !== "string") return;
      try {
        if (JSON.parse(e.data).event === "onError") reportLinkFailure(src);
      } catch {
        // not a player event
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [show, src]);

  if (!show) return null;
  return (
    <aside
      aria-label="Music player"
      data-geo="player"
      className="glass fixed right-2.5 bottom-[176px] z-10 w-[min(320px,calc(100vw-20px))] overflow-hidden rounded-[16px] p-0 sm:right-4 sm:bottom-[92px]"
    >
      <iframe
        key={revision}
        ref={frame}
        src={withEvents(src)}
        title="Music player"
        allow="autoplay; encrypted-media; clipboard-write"
        onLoad={() => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*")}
        className="block h-[152px] w-full border-0"
      />
    </aside>
  );
}
