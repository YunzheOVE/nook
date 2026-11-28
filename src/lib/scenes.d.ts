import type { SceneId } from "@/config";

export type SceneState = { progress: number; rest: boolean; lit: boolean; still: boolean };

export function createScene(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  id: SceneId,
): { frame(t: number, dt: number, state: SceneState): void };

export const SCENES: Record<SceneId, { name: string; blurb: string }>;
