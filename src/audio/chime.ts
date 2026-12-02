// The end-of-session chime, scheduled on the audio clock (PLAN M1) so it rings on time even
// when the tab is hidden and its timers are throttled. The sounds are today's (src/lib/audio.ts).
// The full sound engine arrives in M5; this owns only the chime and its AudioContext.
"use client";
import type { ChimeId } from "@/core/schema";

type Ctx = AudioContext;

/** How far ahead a chime is still worth scheduling; anything later is rescheduled as it nears. */
const LATE_MS = 1500;

export type ChimeLog = { id: string; kind: ChimeId; dueAt: number; scheduledAt: number; played?: number };

export class Chime {
  private ctx: Ctx | null = null;
  private bus: GainNode | null = null;
  private pending: { id: string; dueAt: number; nodes: AudioScheduledSourceNode[] } | null = null;
  /** The latest schedule asked for while the context was still starting; applied once it runs. */
  private wanted: { id: string; dueAt: number; kind: ChimeId } | null = null;
  /** Recent schedules, for the acceptance check and for not ringing twice. */
  readonly log: ChimeLog[] = [];

  /** Call from a click or key press: browsers only let audio start from one. */
  unlock() {
    if (typeof window === "undefined") return;
    try {
      if (!this.ctx) {
        const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!C) return;
        this.ctx = new C();
        this.bus = this.ctx.createGain();
        this.bus.gain.value = 0.9;
        this.bus.connect(this.ctx.destination);
        this.ctx.addEventListener("statechange", () => {
          const w = this.wanted;
          if (w && this.ready) this.schedule(w.id, w.dueAt, w.kind);
        });
      }
      void this.ctx.resume().catch(() => {});
    } catch {
      this.ctx = null; // Web Audio unavailable: the timer runs silent
    }
  }

  get ready() {
    return this.ctx?.state === "running";
  }

  /** Rings `kind` when the clock reaches `dueAt` (epoch ms). Replaces any earlier schedule. */
  schedule(id: string, dueAt: number, kind: ChimeId) {
    if (this.pending?.id === id && Math.abs(this.pending.dueAt - dueAt) < 5) return;
    this.cancel();
    if (kind === "off") return;
    if (!this.ctx || !this.ready) {
      this.wanted = { id, dueAt, kind }; // a context that is resuming rings it once it runs
      return;
    }
    this.wanted = null;
    const lead = (dueAt - Date.now()) / 1000;
    if (lead < -LATE_MS / 1000) return;
    const nodes = this.ring(kind, this.ctx.currentTime + Math.max(0, lead));
    this.pending = { id, dueAt, nodes };
    this.log.push({ id, kind, dueAt, scheduledAt: Date.now() });
    if (this.log.length > 20) this.log.shift();
  }

  cancel() {
    this.wanted = null;
    if (!this.pending) return;
    const ctx = this.ctx;
    for (const n of this.pending.nodes) {
      try {
        if (ctx && this.pending.dueAt > Date.now()) n.stop();
      } catch {
        // already stopped
      }
    }
    if (this.pending.dueAt > Date.now()) {
      const i = this.log.findLastIndex((l) => l.id === this.pending!.id);
      if (i >= 0) this.log.splice(i, 1);
    }
    this.pending = null;
  }

  /** True when the chime for session `id` is already set to ring (or has rung) on the audio clock. */
  covers(id: string) {
    return this.log.some((l) => l.id === id);
  }

  /** Rings now, for an end this tab noticed without a schedule (e.g. sound was unlocked late). */
  now(id: string, kind: ChimeId) {
    if (kind === "off" || !this.ctx || !this.ready || this.covers(id)) return;
    this.ring(kind, this.ctx.currentTime);
    this.log.push({ id, kind, dueAt: Date.now(), scheduledAt: Date.now(), played: Date.now() });
  }

  /** A short test ring (Settings' Test button later; M1 has none). */
  test(kind: ChimeId) {
    this.unlock();
    if (this.ctx && kind !== "off") this.ring(kind, this.ctx.currentTime + 0.05);
  }

  private ring(kind: ChimeId, start: number): AudioScheduledSourceNode[] {
    const ctx = this.ctx!;
    const nodes: AudioScheduledSourceNode[] = [];
    const tone = (f: number, at: number, peak: number, decay: number) => {
      const o = ctx.createOscillator();
      o.type = "sine";
      o.frequency.value = f;
      const g = ctx.createGain();
      const t = start + at;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      o.connect(g).connect(this.bus!);
      o.start(t);
      o.stop(t + decay + 0.1);
      nodes.push(o);
    };
    if (kind === "bell") {
      tone(784, 0, 0.18, 2.4);
      tone(1175, 0.35, 0.18, 2.4);
    } else if (kind === "bowl") {
      // two close tones beat slowly, like a singing bowl
      tone(220, 0, 0.16, 5);
      tone(222.5, 0, 0.12, 5);
      tone(660, 0, 0.04, 3.5);
    } else {
      // wind chime: a few bright notes from a pentatonic scale
      const notes = [784, 880, 1047, 1175, 1319, 1568];
      for (let i = 0; i < 6; i++) tone(notes[Math.floor(Math.random() * notes.length)], i * (0.12 + Math.random() * 0.18), 0.07, 2.8);
    }
    return nodes;
  }
}

export const chime = new Chime();

// Read by scripts/m1-acceptance.mjs to check the chime is set for the session's end.
declare global {
  interface Window {
    __nookChime?: readonly ChimeLog[];
  }
}
if (typeof window !== "undefined") window.__nookChime = chime.log;
