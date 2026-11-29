"use client";
import { useEffect, useRef, useState } from "react";
import type { Sky } from "@/config";
import type { Room, Spot } from "@/rooms";
import { createCodeScene, skyAt } from "@/lib/code-scene";
import { CODE_ROOMS, type CodeRoomId } from "@/lib/code-rooms";
import { createHybridScene, HYBRID_ROOMS, loadHybridArtwork, type HybridRoomId } from "@/lib/hybrid-scene";

type Props = {
  room: Room;
  sky: Sky;
  lamp: boolean;
  rain: boolean; // rain on the glass shows while the rain sound is on
  calm: boolean; // calm motion switch
  isOn: (spot: Spot) => boolean;
  onSpot: (spot: Spot) => void;
};

// Rooms are 16:9, scaled to cover the screen; phones see the middle of the room.
const W = 1600;
const H = 900;
const pct = (f: number) => `${f * 100}%`;

export function SceneCanvas(props: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const spotsRef = useRef<HTMLDivElement>(null);
  const live = useRef(props);
  const [shown, setShown] = useState<string | null>(null);
  useEffect(() => {
    live.current = props;
  });

  const code = props.room.code;
  const hybrid = props.room.hybrid;
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !code) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let scene: ReturnType<typeof createCodeScene> | ReturnType<typeof createHybridScene> | null = null;
    const art = hybrid ? HYBRID_ROOMS[hybrid] : undefined;
    let artwork: HTMLImageElement | null = null;
    let disposed = false;
    let raf = 0;
    let last = performance.now();
    let lastDraw = 0;
    let lastState = "";

    const draw = (now: number, force: boolean) => {
      if (!scene) return;
      const p = live.current;
      const still = p.calm || reduce.matches;
      const t = skyAt(p.sky);
      const state = `${t}/${p.lamp}/${p.rain}/${still}`;
      // A still image needs no recompositing unless the user changes its lighting/weather.
      if (!force && state === lastState && still) return;
      if (!force && now - lastDraw < 33) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      lastDraw = now;
      lastState = state;
      scene.frame(now / 1000, dt, { t, lamp: p.lamp, rain: p.rain, still });
    };

    const makeScene = () => {
      scene = art && artwork ? createHybridScene(canvas, art, artwork) : createCodeScene(canvas, CODE_ROOMS[code]);
      draw(performance.now(), true);
    };

    const size = () => {
      const s = Math.max(window.innerWidth / W, window.innerHeight / H);
      const cw = Math.round(W * s);
      const ch = Math.round(H * s);
      const q = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.style.width = `${cw}px`;
      canvas.style.height = `${ch}px`;
      if (spotsRef.current) {
        spotsRef.current.style.width = `${cw}px`;
        spotsRef.current.style.height = `${ch}px`;
      }
      canvas.width = Math.round(cw * q);
      canvas.height = Math.round(ch * q);
      makeScene();
    };

    const loop = (now: number) => {
      if (!document.hidden) draw(now, false);
      raf = requestAnimationFrame(loop);
    };
    size();
    setShown(code);
    // The procedural scene is available immediately and remains valid if the artwork fails to load.
    if (art) void loadHybridArtwork(art.src).then((image) => {
      if (disposed) return;
      artwork = image;
      makeScene();
    }).catch(() => { /* keep the procedural fallback */ });
    raf = requestAnimationFrame(loop);
    window.addEventListener("resize", size);
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", size);
    };
  }, [code, hybrid]);

  return (
    <>
      <div className="scene" aria-hidden="true">
        <canvas ref={ref} data-shown={shown === code} />
      </div>
      <div className="spots-layer">
        <div className="spots" ref={spotsRef}>
          {props.room.spots?.map((s) => {
            const on = props.isOn(s);
            const [x0, y0, x1, y1] = s.at;
            return (
              <button
                key={s.id}
                type="button"
                className="spot"
                aria-pressed={on}
                aria-label={s.label}
                style={{ left: pct(x0), top: pct(y0), width: pct(x1 - x0), height: pct(y1 - y0) }}
                onClick={() => props.onSpot(s)}
              >
                <span className="spot-label" aria-hidden="true">
                  {s.label} · {on ? "on" : "off"}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}

/** A still frame of a room, for the room gallery. */
export function CodeThumb({ code, hybrid, sky }: { code: CodeRoomId; hybrid?: HybridRoomId; sky: Sky }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const state = { t: skyAt(sky), lamp: true, rain: false, still: true };
    createCodeScene(canvas, CODE_ROOMS[code]).frame(20, 0, state);
    const art = hybrid ? HYBRID_ROOMS[hybrid] : undefined;
    let disposed = false;
    if (art) void loadHybridArtwork(art.src).then((image) => {
      if (!disposed) createHybridScene(canvas, art, image).frame(20, 0, state);
    }).catch(() => { /* keep the procedural fallback */ });
    return () => { disposed = true; };
  }, [code, hybrid, sky]);
  return <canvas ref={ref} width={480} height={270} />;
}
