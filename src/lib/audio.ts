// Ambient sound made in the browser with the Web Audio API: no files, no streams, works offline.
import { levelsOf, type ChimeId, type SoundId } from "@/config";

type Channel = { gain: GainNode; source: AudioBufferSourceNode };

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

// Wind gusts: a sweeping band-pass over pink noise, rendered offline into a 12 s loop.
async function gusts(sampleRate: number) {
  const seconds = 12;
  const ctx = new OfflineAudioContext(2, sampleRate * seconds, sampleRate);
  const src = ctx.createBufferSource();
  src.buffer = noise(ctx, seconds, "pink");
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.Q.value = 0.9;
  const g = ctx.createGain();
  for (let t = 0; t <= seconds; t += 1.5) {
    bp.frequency.linearRampToValueAtTime(300 + Math.random() * 700, t);
    g.gain.linearRampToValueAtTime(0.5 + Math.random() * 0.9, t);
  }
  bp.frequency.linearRampToValueAtTime(500, seconds);
  g.gain.linearRampToValueAtTime(1, seconds);
  src.connect(bp).connect(g).connect(ctx.destination);
  src.start();
  return ctx.startRendering();
}

// Rail joints: a pair of soft thuds every ~1.1 s, the second slightly quieter.
function clacks(ctx: BaseAudioContext) {
  const seconds = 8.8;
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let beat = 0; beat < 8; beat++) {
      for (const [off, amp] of [[0, 0.5], [0.16, 0.35]]) {
        const at = Math.floor((beat * 1.1 + off) * ctx.sampleRate);
        for (let i = 0; i < ctx.sampleRate * 0.08; i++) d[at + i] += (Math.random() * 2 - 1) * amp * Math.exp(-i / (ctx.sampleRate * 0.015));
      }
    }
  }
  return buf;
}

// Crickets: groups of three quick 4.6 kHz chirps, a different rhythm in each ear.
function crickets(ctx: BaseAudioContext) {
  const seconds = 10;
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let t = Math.random() * 0.5; t < seconds - 0.5; t += 0.6 + Math.random() * 0.9) {
      for (let k = 0; k < 3; k++) {
        const at = Math.floor((t + k * 0.045) * ctx.sampleRate), n = Math.floor(ctx.sampleRate * 0.03);
        for (let i = 0; i < n; i++) d[at + i] += Math.sin((2 * Math.PI * 4600 * i) / ctx.sampleRate) * Math.sin((Math.PI * i) / n) * 0.18;
      }
    }
  }
  return buf;
}

export class Ambience {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private channels = new Map<SoundId, Channel>();
  private levels: Record<SoundId, number> = levelsOf({});
  private masterLevel = 0.6;
  private playing = false;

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
      this.channels.set(id, { gain, source: sources[0] });
    };

    const rainG = ctx.createGain();
    add("rain", [loop(noise(ctx, 6, "pink"), filter("highpass", 500), filter("lowpass", 7000), rainG)], rainG);

    const fireG = ctx.createGain();
    add("fire", [
      loop(noise(ctx, 6, "brown"), filter("lowpass", 400), fireG),
      loop(sparks(ctx, 9, 7, 0), filter("highpass", 1800), fireG),
    ], fireG);

    const cafeG = ctx.createGain();
    add("cafe", [
      loop(noise(ctx, 8, "pink"), filter("bandpass", 600, 0.5), cafeG),
      loop(sparks(ctx, 13, 0.4, 2600), cafeG),
    ], cafeG);

    const brownG = ctx.createGain();
    add("brown", [loop(noise(ctx, 6, "brown"), filter("lowpass", 900), brownG)], brownG);

    const lofiG = ctx.createGain();
    const pad = await lofiPad(ctx.sampleRate);
    add("lofi", [loop(pad, lofiG), loop(sparks(ctx, 7, 3, 0), filter("bandpass", 3000, 1), lofiG)], lofiG);

    // wind: pink noise through a slowly sweeping band, rendered as a long loop
    const windG = ctx.createGain();
    add("wind", [loop(await gusts(ctx.sampleRate), windG)], windG);

    // train: low rumble plus the clack-clack of rail joints
    const trainG = ctx.createGain();
    add("train", [loop(noise(ctx, 6, "brown"), filter("lowpass", 180), trainG), loop(clacks(ctx), filter("bandpass", 900, 0.8), trainG)], trainG);

    // crickets: short high chirps in groups, scattered left and right
    const cricketG = ctx.createGain();
    add("crickets", [loop(crickets(ctx), filter("highpass", 3000), cricketG)], cricketG);
  }
}
