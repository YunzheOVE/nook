"use client";
import { useEffect, useRef } from "react";
import type { SceneId } from "@/config";
import { createScene } from "@/lib/scenes";

// A small still painting of a room, drawn once, for the room picker.
export function RoomThumb({ id }: { id: SceneId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const w = 320, h = 180;
    canvas.width = w;
    canvas.height = h;
    createScene(ctx, w, h, id).frame(12, 0, { progress: 0.55, rest: false, lit: true, still: true });
  }, [id]);
  return <canvas ref={ref} aria-hidden="true" />;
}
