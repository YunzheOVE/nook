// The room's frame loop (PLAN §3, §6): reads the session, eases the story, prints frames at up
// to 30 fps, and lets the governor lower resolution, then frame rate, then fall back to a still
// that refreshes every few seconds when the draw budget is missed.
import { DEFAULT_DECOR, decorCacheKey, type CabinDecor } from "../../core/decor.ts";
import { DEFAULT_PET, PET_INDEX, type PetKind } from "../../core/pet.ts";
import type { Session } from "../../core/schema.ts";
import { progressAt } from "../../core/timer.ts";
import type { RoomDef, RoomLayout, StoryFrame } from "../types.ts";
import { createStillCache } from "./cache.ts";
import { drawFrame } from "./canvas.ts";
import { ease } from "./ease.ts";
import { createGovernor } from "./governor.ts";

// ---- pure: where the story is heading, and how the shown frame follows ----

export type Targets = { p: number; rest: number; paused: number };

/**
 * Focus: p is the session's progress. A break relaxes the room (rest = 1) and walks the story
 * back from night to dusk, so the next focus starts where the room already is. Paused holds p.
 */
export function targetsOf(t: Session, now: number): Targets {
  const paused = t.status === "paused" ? 1 : 0;
  if (t.mode === "focus") return { p: progressAt(t, now), rest: 0, paused };
  return { p: t.status === "idle" ? 1 : 1 - progressAt(t, now), rest: 1, paused };
}

/** A change bigger than this between two frames is a jump (restart, skip, ±5, a touch), and eases. */
export const JUMP = 0.02;

/**
 * Follows a target per key: steady drift passes straight through, a jump glides over
 * ROOM_EASE_MS from what was on screen, never overshooting.
 */
export function createFollower() {
  const state = new Map<string, { shown: number; from: number; target: number; start: number }>();
  return {
    step(targets: Readonly<Record<string, number>>, now: number, instant = false): Record<string, number> {
      const out: Record<string, number> = {};
      for (const [k, target] of Object.entries(targets)) {
        let s = state.get(k);
        if (!s || instant) {
          s = { shown: target, from: target, target, start: -Infinity };
          state.set(k, s);
        } else if (Math.abs(target - s.target) > JUMP) {
          s.from = s.shown;
          s.start = now;
        }
        s.target = target;
        s.shown = ease(s.from, target, now - s.start);
        out[k] = s.shown;
      }
      return out;
    },
  };
}

/** The frame the room draws: its story at the eased p and rest, with `paused` added. */
export function frameOf(room: Pick<RoomDef, "story" | "objects">, targets: Targets, objects: Readonly<Record<string, boolean>>): StoryFrame {
  const states = { ...Object.fromEntries(room.objects.map((o) => [o.id, o.initial])), ...objects };
  return { ...room.story(targets.p, targets.rest, states), paused: targets.paused };
}

// ---- the loop (browser only) ----

export type RoomStats = { frame: StoryFrame; draws: number[]; printMs: number; dpr: number; fps: number };

type Source = {
  room: () => RoomDef;
  session: () => Session;
  objects: () => Readonly<Record<string, boolean>>;
  calm: () => boolean;
  pet?: () => PetKind;
  decor?: () => CabinDecor;
  /** Called with each new layout, so the page can place markers and hit areas. */
  onLayout?: (layout: RoomLayout) => void;
};

const STILL_REFRESH_MS = 3000;

/** Runs the room on a canvas until the returned function is called. */
export function mountRoom(canvas: HTMLCanvasElement, src: Source) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const cache = createStillCache();
  const governor = createGovernor(window.devicePixelRatio || 1);
  const follower = createFollower();
  const stats: RoomStats = { frame: {}, draws: [], printMs: 0, dpr: governor.quality.dpr, fps: governor.quality.fps };
  // Only for scripts/cabin-acceptance.mjs, which sets __nookProbe before the page loads.
  const w = window as unknown as { __nookProbe?: boolean; __nookRoom?: RoomStats };
  if (w.__nookProbe) w.__nookRoom = stats;
  let raf = 0;
  let last = 0; // time of the last printed frame
  let layout: RoomLayout | null = null;
  let size = "";
  let decorKey = "";
  let first = true;
  let lastKey = "";
  let dirty = true; // the canvas was cleared (resize or decor change) and must be printed whatever the story
  const t0 = performance.now();

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const q = governor.quality;
    const interval = q.fps === 0 ? STILL_REFRESH_MS : 1000 / q.fps;
    if (now - last < interval - 4) return;
    const elapsed = last ? now - last : interval;
    last = now;
    const room = src.room();
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const decor = src.decor?.() ?? DEFAULT_DECOR;
    const nextDecorKey = decorCacheKey(decor);
    const key = `${w}x${h}@${q.dpr}`;
    if (key !== size) {
      size = key;
      canvas.width = Math.round(w * q.dpr);
      canvas.height = Math.round(h * q.dpr);
      layout = { ...room.layout(w, h), decor };
      decorKey = nextDecorKey;
      src.onLayout?.(layout);
      dirty = true;
    } else if (nextDecorKey !== decorKey && layout) {
      decorKey = nextDecorKey;
      layout = { ...layout, decor };
      dirty = true;
    }
    const calm = src.calm();
    const raw = frameOf(room, targetsOf(src.session(), Date.now()), src.objects());
    const petKind = PET_INDEX[src.pet?.() ?? DEFAULT_PET];
    const shown = { ...follower.step(raw, now, first || q.fps === 0), petKind };
    first = false;
    // in Calm motion nothing moves by itself: skip frames whose story hasn't changed
    const frameKey = Object.values(shown).map((x) => x.toFixed(3)).join();
    if (calm && !dirty && frameKey === lastKey) return;
    lastKey = frameKey;
    dirty = false;
    const d0 = performance.now();
    cache.lastPrintMs = 0;
    drawFrame(ctx, room, layout!, shown, now - t0, calm, q.dpr, cache, decorKey);
    const drawMs = performance.now() - d0;
    if (cache.lastPrintMs) {
      stats.printMs = cache.lastPrintMs;
      governor.clearSamples();
    } else {
      governor.record(drawMs, elapsed);
      stats.draws.push(drawMs);
      if (stats.draws.length > 600) stats.draws.splice(0, stats.draws.length - 600);
    }
    stats.frame = shown;
    stats.dpr = governor.quality.dpr;
    stats.fps = governor.quality.fps;
  };

  const start = () => {
    cancelAnimationFrame(raf);
    last = 0;
    governor.clearSamples();
    if (!document.hidden) raf = requestAnimationFrame(frame);
  };
  const resize = new ResizeObserver(() => {
    last = 0; // print the new size at once
  });
  resize.observe(canvas);
  start();
  document.addEventListener("visibilitychange", start);
  return () => {
    cancelAnimationFrame(raf);
    resize.disconnect();
    document.removeEventListener("visibilitychange", start);
    cache.clear();
  };
}
