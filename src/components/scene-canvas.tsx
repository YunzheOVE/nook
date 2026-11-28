"use client";
import { useEffect, useRef } from "react";
import type { SceneId } from "@/config";
import { createScene } from "@/lib/scenes";

type Props = {
  scene: SceneId;
  progress: number; // 1 at the start of a focus session, 0 at its end
  rest: boolean; // on a break
  lit: boolean; // a focus session is running
  calm: boolean; // calm motion switch
};

// Rooms are composed at 16:9 and scaled to cover the screen, so phones see the middle of the room.
const W = 1600;
const H = 900;

export function SceneCanvas(props: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef(props);
  useEffect(() => {
    live.current = props;
  });

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let scene: ReturnType<typeof createScene> | null = null;
    let raf = 0;
    let last = performance.now();
    let lastDraw = 0;

    const draw = (now: number, force: boolean) => {
      if (!scene) return;
      const p = live.current;
      const still = p.calm || reduce.matches;
      // shortcut: 30 fps cap (1 fps when still) keeps a full-screen canvas light on battery
      if (!force && now - lastDraw < (still ? 1000 : 33)) return;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      lastDraw = now;
      scene.frame(now / 1000, dt, { progress: p.progress, rest: p.rest, lit: p.lit, still });
    };

    const size = () => {
      const s = Math.max(window.innerWidth / W, window.innerHeight / H);
      const cw = Math.round(W * s);
      const ch = Math.round(H * s);
      const q = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.style.width = `${cw}px`;
      canvas.style.height = `${ch}px`;
      canvas.width = Math.round(cw * q);
      canvas.height = Math.round(ch * q);
      ctx.setTransform(q, 0, 0, q, 0, 0);
      scene = createScene(ctx, cw, ch, live.current.scene);
      draw(performance.now(), true);
    };

    const loop = (now: number) => {
      if (!document.hidden) draw(now, false);
      raf = requestAnimationFrame(loop);
    };

    size();
    raf = requestAnimationFrame(loop);
    window.addEventListener("resize", size);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", size);
    };
  }, [props.scene]);

  return (
    <div className="scene" aria-hidden="true">
      <canvas ref={ref} />
    </div>
  );
}
