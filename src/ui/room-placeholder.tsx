"use client";
// The flat placeholder room for M1 (PLAN §6): a cabin wall and window in the linocut inks that
// darkens as focus runs and lightens on a break. It reads the stored session itself, so the
// room moves without re-rendering React. The real room engine replaces it in M4.
import { useEffect, useRef } from "react";
import { progressAt } from "@/core/timer";
import { sessionStore } from "@/store/nook";
import { darkness, easeToward, mixHex } from "./room-math";

const DUSK = { wall: "#4a548f", sky: "#8d9ad4", floor: "#3a4377", sill: "#2c3463" };
const NIGHT = { wall: "#1a1f3d", sky: "#0f1330", floor: "#141831", sill: "#0e1126" };
const PAPER = "#efe6d2";
const FRAME_MS = 1000 / 30;

export function RoomPlaceholder() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let shown = -1;
    let raf = 0;
    let last = 0;
    let size = "";

    const draw = (d: number) => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const key = `${w}x${h}@${dpr}`;
      if (key !== size) {
        size = key;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const c = (k: keyof typeof DUSK) => mixHex(DUSK[k], NIGHT[k], d);
      const tall = w / h < 1;
      ctx.fillStyle = c("wall");
      ctx.fillRect(0, 0, w, h);
      // window: landscape sits right of centre; portrait is centred high, above the bar
      const win = tall ? [w * 0.18, h * 0.08, w * 0.64, h * 0.34] : [w * 0.4, h * 0.1, w * 0.36, h * 0.46];
      const [x, y, ww, wh] = win;
      ctx.fillStyle = c("sill");
      ctx.fillRect(x - 10, y - 10, ww + 20, wh + 20);
      ctx.fillStyle = c("sky");
      ctx.fillRect(x, y, ww, wh);
      // the moon climbs as night comes
      ctx.fillStyle = mixHex("#d8cfb9", PAPER, d);
      ctx.beginPath();
      ctx.arc(x + ww * 0.7, y + wh * (0.75 - 0.45 * d), Math.min(ww, wh) * 0.09, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c("sill");
      ctx.fillRect(x + ww / 2 - 4, y, 8, wh);
      ctx.fillRect(x, y + wh / 2 - 4, ww, 8);
      const floorY = tall ? h * 0.62 : h * 0.72;
      ctx.fillStyle = c("floor");
      ctx.fillRect(0, floorY, w, h - floorY);
    };

    const frame = (t: number) => {
      raf = requestAnimationFrame(frame);
      if (t - last < FRAME_MS) return;
      const dt = last ? t - last : 0;
      last = t;
      const target = darkness(sessionStore.get(), progressAt(sessionStore.get(), Date.now()));
      const next = shown < 0 || matchMedia("(prefers-reduced-motion: reduce)").matches ? target : easeToward(shown, target, dt);
      const resized = `${canvas.clientWidth}x${canvas.clientHeight}` !== size.split("@")[0];
      if (Math.abs(next - shown) > 0.0005 || resized) {
        shown = next;
        draw(shown);
      }
    };
    const start = () => {
      cancelAnimationFrame(raf);
      last = 0;
      if (!document.hidden) raf = requestAnimationFrame(frame);
    };
    start();
    document.addEventListener("visibilitychange", start);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", start);
    };
  }, []);

  return <canvas ref={ref} className="absolute inset-0 block size-full" aria-hidden="true" />;
}
