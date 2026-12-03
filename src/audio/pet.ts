"use client";
// Soft, cozy Web Audio feedback when petting your companion. Gentle and quiet by default,
// never startling, and gracefully silent if Web Audio is unavailable.
import type { PetKind } from "@/core/pet";

let ctx: AudioContext | null = null;

function audioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!ctx || ctx.state === "closed") {
      const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!C) return null;
      ctx = new C();
    }
    if (ctx.state === "suspended") void ctx.resume().catch(() => {});
    return ctx;
  } catch {
    return null;
  }
}

/** Plays a whisper-quiet, warm one-shot companion sound on a user click/tap. */
export function playPetSound(kind: PetKind) {
  if (kind === "off") return;
  const c = audioContext();
  if (!c) return;
  const t = c.currentTime + 0.02;

  try {
    if (kind === "cat") {
      // Soft velvety purr: warm low murmur amplitude-modulated around 25 Hz
      const filter = c.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 260;
      filter.Q.value = 0.8;

      const env = c.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.09, t + 0.3);
      env.gain.setValueAtTime(0.08, t + 1.1);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 1.85);

      const amp = c.createGain();
      amp.gain.value = 0.55;

      const lfo = c.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 25;
      const lfoDepth = c.createGain();
      lfoDepth.gain.value = 0.4;
      lfo.connect(lfoDepth).connect(amp.gain);

      const o1 = c.createOscillator();
      o1.type = "triangle";
      o1.frequency.setValueAtTime(76, t);
      o1.frequency.linearRampToValueAtTime(68, t + 1.8);

      const o2 = c.createOscillator();
      o2.type = "sine";
      o2.frequency.setValueAtTime(148, t);
      o2.frequency.linearRampToValueAtTime(134, t + 1.8);
      const o2g = c.createGain();
      o2g.gain.value = 0.35;

      o1.connect(amp);
      o2.connect(o2g).connect(amp);
      amp.connect(filter).connect(env).connect(c.destination);

      lfo.start(t);
      o1.start(t);
      o2.start(t);
      lfo.stop(t + 1.9);
      o1.stop(t + 1.9);
      o2.stop(t + 1.9);
    } else if (kind === "dog") {
      // Cozy muffled tail-thumps on the rug followed by a soft happy low sigh
      const thump = (at: number, peak: number) => {
        const o = c.createOscillator();
        o.type = "sine";
        o.frequency.setValueAtTime(110, at);
        o.frequency.exponentialRampToValueAtTime(52, at + 0.14);
        const g = c.createGain();
        g.gain.setValueAtTime(0.0001, at);
        g.gain.linearRampToValueAtTime(peak, at + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, at + 0.18);
        o.connect(g).connect(c.destination);
        o.start(at);
        o.stop(at + 0.2);
      };
      thump(t, 0.08);
      thump(t + 0.22, 0.065);
      thump(t + 0.44, 0.045);

      // Warm gentle happy hum
      const hum = c.createOscillator();
      hum.type = "sine";
      hum.frequency.setValueAtTime(195, t + 0.1);
      hum.frequency.exponentialRampToValueAtTime(155, t + 0.65);
      const hg = c.createGain();
      hg.gain.setValueAtTime(0.0001, t + 0.1);
      hg.gain.linearRampToValueAtTime(0.032, t + 0.22);
      hg.gain.exponentialRampToValueAtTime(0.0001, t + 0.72);
      hum.connect(hg).connect(c.destination);
      hum.start(t + 0.1);
      hum.stop(t + 0.76);
    } else if (kind === "owl") {
      // Whisper-soft muted two-note flute-like "hoo-hoo"
      const hoot = (at: number, f0: number, f1: number, dur: number, peak: number) => {
        const o = c.createOscillator();
        o.type = "sine";
        o.frequency.setValueAtTime(f0, at);
        o.frequency.exponentialRampToValueAtTime(f1, at + dur);
        const g = c.createGain();
        g.gain.setValueAtTime(0.0001, at);
        g.gain.linearRampToValueAtTime(peak, at + 0.08);
        g.gain.setValueAtTime(peak * 0.85, at + dur * 0.55);
        g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
        o.connect(g).connect(c.destination);
        o.start(at);
        o.stop(at + dur + 0.05);
      };
      hoot(t, 415, 392, 0.32, 0.042);
      hoot(t + 0.42, 370, 330, 0.55, 0.048);
    }
  } catch {
    // Web Audio error: stay silent
  }
}
