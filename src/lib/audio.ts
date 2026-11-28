// Ambient sound with the Web Audio API: CC0 field recordings for real places (public/sounds, credits in
// docs/sound-credits.md), generated noise and lo-fi for the rest. Recordings load the first time they're turned up.
import { levelsOf, type ChimeId, type SoundId } from "@/config";

type Channel = { gain: GainNode };

const RECORDED: Partial<Record<SoundId, string>> = {
  rain: "/sounds/rain.mp3", fire: "/sounds/fire.mp3", cafe: "/sounds/cafe.mp3",
  wind: "/sounds/wind.mp3", train: "/sounds/train.mp3", crickets: "/sounds/crickets.mp3",
};

const FADE_IN = 3; // seconds; sound never starts loud

function noise(ctx: BaseAudioContext, seconds: number, kind: "white" | "pink" | "brown") {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === "white") d[i] = w * 0.3;
      else if (kind === "pink") {
        b0 = 0.99765 * b0 + w * 0.099;
        b1 = 0.963 * b1 + w * 0.2965;
        b2 = 0.57 * b2 + w * 1.0526;
        d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.06;
      } else {
        last = (last + 0.02 * w) / 1.02;
        d[i] = last * 3.2;
      }
    }
  }
  return buf;
}

// Sparse decaying clicks: fire crackle or café cups, generated once and looped.
function sparks(ctx: BaseAudioContext, seconds: number, perSecond: number, pitch: number) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    const count = Math.floor(seconds * perSecond);
    for (let n = 0; n < count; n++) {
      const at = Math.floor(Math.random() * (len - ctx.sampleRate * 0.3));
      const amp = 0.15 + Math.random() * 0.35;
      const decay = pitch ? 0.25 : 0.012;
      const dur = Math.floor(ctx.sampleRate * decay * 3);
      const f = pitch * (0.9 + Math.random() * 0.3);
      for (let i = 0; i < dur; i++) {
        const tt = i / ctx.sampleRate;
        const env = Math.exp(-tt / decay);
        const v = pitch ? Math.sin(2 * Math.PI * f * tt) : Math.random() * 2 - 1;
        d[at + i] += v * env * amp;
      }
    }
  }
  return buf;
}

// A slow four-chord loop with soft detuned voices, rendered once offline.
async function lofiPad(sampleRate: number) {
  const seconds = 16;
  const ctx = new OfflineAudioContext(2, sampleRate * seconds, sampleRate);
  const out = ctx.createBiquadFilter();
  out.type = "lowpass";
  out.frequency.value = 1100;
  out.connect(ctx.destination);
  const chords = [
    [53, 57, 60, 64], // Fmaj7
    [52, 55, 59, 62], // Em7
    [50, 53, 57, 60], // Dm7
    [48, 52, 55, 59], // Cmaj7
  ];
  const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
  chords.forEach((notes, c) => {
    const t0 = c * 4;
    notes.forEach((m, k) => {
      for (const detune of [-6, 6]) {
        const o = ctx.createOscillator();
        o.type = "triangle";
        o.frequency.value = hz(m);
        o.detune.value = detune;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, t0);
        g.gain.linearRampToValueAtTime(0.05, t0 + 0.6 + k * 0.08);
        g.gain.linearRampToValueAtTime(0.035, t0 + 3.2);
        g.gain.linearRampToValueAtTime(0, t0 + 4);
        o.connect(g).connect(out);
        o.start(t0);
        o.stop(t0 + 4);
      }
    });
    const bass = ctx.createOscillator();
    bass.type = "sine";
    bass.frequency.value = hz(notes[0] - 12);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0, t0);
    bg.gain.linearRampToValueAtTime(0.12, t0 + 0.05);
    bg.gain.exponentialRampToValueAtTime(0.001, t0 + 3.8);
    bass.connect(bg).connect(out);
    bass.start(t0);
    bass.stop(t0 + 4);
  });
  return ctx.startRendering();
}

export class Ambience {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private channels = new Map<SoundId, Channel>();
  private levels: Record<SoundId, number> = levelsOf({});
  private masterLevel = 0.6;
  private playing = false;
  private requested = new Set<SoundId>();

  /** Must be called from a click or key press (browser autoplay rules). */
  async play() {
    if (!this.ctx) await this.build();
    const ctx = this.ctx!;
    await ctx.resume();
    if (this.playing) return;
    this.playing = true;
    const g = this.master!.gain;
    g.cancelScheduledValues(ctx.currentTime);
    g.setValueAtTime(g.value, ctx.currentTime);
    g.linearRampToValueAtTime(this.masterLevel, ctx.currentTime + FADE_IN);
  }

  stop() {
    if (!this.ctx || !this.playing) return;
    this.playing = false;
    const g = this.master!.gain;
    const now = this.ctx.currentTime;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(0, now + 1.2);
  }

  setMaster(v: number) {
    this.masterLevel = v;
    if (this.ctx && this.playing) this.master!.gain.setTargetAtTime(v, this.ctx.currentTime, 0.1);
  }

  setLevels(levels: Record<SoundId, number>) {
    this.levels = { ...levels };
    if (!this.ctx) return;
    for (const [id, ch] of this.channels) ch.gain.gain.setTargetAtTime(Number.isFinite(levels[id]) ? levels[id] : 0, this.ctx.currentTime, 0.15);
    this.loadRecordings();
  }

  /** Fetch each recording the first time its level goes above zero; it joins the mix once decoded. */
  private loadRecordings() {
    const ctx = this.ctx;
    if (!ctx) return;
    for (const [id, url] of Object.entries(RECORDED) as [SoundId, string][]) {
      if (!(this.levels[id] > 0) || this.requested.has(id)) continue;
      this.requested.add(id);
      fetch(url)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`${url}: ${r.status}`))))
        .then((data) => ctx.decodeAudioData(data))
        .then((buf) => {
          const gain = ctx.createGain();
          gain.gain.value = 0;
          const src = ctx.createBufferSource();
          src.buffer = buf;
          src.loop = true;
          src.connect(gain).connect(this.master!);
          // random start point so two sessions don't begin on the same raindrop
          src.start(0, Math.random() * buf.duration);
          gain.gain.setTargetAtTime(this.levels[id] ?? 0, ctx.currentTime, 0.6);
          this.channels.set(id, { gain });
        })
        .catch(() => this.requested.delete(id)); // try again on the next level change
    }
  }

  /** The end-of-session sound. Plays at its own level so it is heard even with sounds off. */
  async chime(kind: ChimeId = "wind") {
    if (kind === "off") return;
    if (!this.ctx) await this.build();
    const ctx = this.ctx!;
    await ctx.resume();
    const ring = (f: number, at: number, peak: number, decay: number, type: OscillatorType = "sine") => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = f;
      const g = ctx.createGain();
      const t = ctx.currentTime + at;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + decay + 0.1);
    };
    if (kind === "bell") {
      ring(784, 0, 0.18, 2.4);
      ring(1175, 0.35, 0.18, 2.4);
    } else if (kind === "bowl") {
      // two close tones beat slowly, like a singing bowl
      ring(220, 0, 0.16, 5);
      ring(222.5, 0, 0.12, 5);
      ring(660, 0, 0.04, 3.5);
    } else {
      // wind chime: a few bright, slightly random notes from a pentatonic scale
      const notes = [1047, 1175, 1319, 1568, 1760, 2093];
      for (let i = 0; i < 6; i++) ring(notes[Math.floor(Math.random() * notes.length)], i * (0.12 + Math.random() * 0.18), 0.07, 2.8);
    }
  }

  private async build() {
    const ctx = new AudioContext();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(ctx.destination);

    const loop = (buf: AudioBuffer, ...chain: AudioNode[]) => {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      let node: AudioNode = src;
      for (const n of chain) node = node.connect(n);
      return src;
    };
    const filter = (type: BiquadFilterType, freq: number, q = 0.7) => {
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.value = freq;
      f.Q.value = q;
      return f;
    };
    const add = (id: SoundId, sources: AudioBufferSourceNode[], gain: GainNode) => {
      gain.gain.value = Number.isFinite(this.levels[id]) ? this.levels[id] : 0;
      gain.connect(this.master!);
      sources.forEach((s) => s.start());
      this.channels.set(id, { gain });
    };

    const brownG = ctx.createGain();
    add("brown", [loop(noise(ctx, 6, "brown"), filter("lowpass", 900), brownG)], brownG);

    const lofiG = ctx.createGain();
    const pad = await lofiPad(ctx.sampleRate);
    add("lofi", [loop(pad, lofiG), loop(sparks(ctx, 7, 3, 0), filter("bandpass", 3000, 1), lofiG)], lofiG);

    this.loadRecordings();
  }
}
