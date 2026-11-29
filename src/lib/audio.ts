// Ambient sound with the Web Audio API: CC0 sound loops (public/sounds, credits in
// docs/sound-credits.md), generated noise and lo-fi for the rest. Loops load only when turned up.
import { levelsOf, type ChimeId, type SoundId } from "@/config";
import { bufferTrim, CHIME_GAIN, layerGain, masterGain, unit } from "./audio-mix";
import { DEFAULT_MUSIC_TRACK, musicTrack, type MusicTrackId } from "./music-tracks";

type Channel = { gain: GainNode; trim: number };
type MusicPlayback = Channel & { id: MusicTrackId; source: AudioBufferSourceNode };

type Recording = { url: string; low: number; high: number; prepared?: boolean };
const RECORDED: Partial<Record<SoundId, Recording>> = {
  rain: { url: "/sounds/rain.mp3", low: 70, high: 5200 },
  fire: { url: "/sounds/fire-soft.wav", low: 75, high: 3900, prepared: true },
  cafe: { url: "/sounds/cafe.mp3", low: 110, high: 1850 },
  wind: { url: "/sounds/wind-soft.wav", low: 55, high: 1900, prepared: true },
  train: { url: "/sounds/train.mp3", low: 55, high: 1450 },
  crickets: { url: "/sounds/crickets.mp3", low: 180, high: 4200 },
};

const FADE_IN = 3; // seconds; sound never starts loud

/** MP3 encoder padding and loop endpoints can make a click. Overlap the tail and head. */
function seamlessLoop(ctx: BaseAudioContext, buf: AudioBuffer, seconds = .6) {
  const n = Math.min(Math.floor(seconds * buf.sampleRate), Math.floor(buf.length / 4));
  if (n < 2) return buf;
  const loop = ctx.createBuffer(buf.numberOfChannels, buf.length - n, buf.sampleRate);
  for (let ch = 0; ch < buf.numberOfChannels; ch++) {
    const src = buf.getChannelData(ch), dst = loop.getChannelData(ch);
    dst.set(src.subarray(0, dst.length));
    for (let i = 0; i < n; i++) {
      const blend = i / (n - 1);
      dst[i] = src[src.length - n + i] * (1 - blend) + src[i] * blend;
    }
  }
  return loop;
}

/** Soften each recording before measuring and trimming its actual output. */
async function prepareRecording(buf: AudioBuffer, spec: Recording) {
  const ctx = new OfflineAudioContext(buf.numberOfChannels, buf.length, buf.sampleRate);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const high = ctx.createBiquadFilter();
  high.type = "highpass";
  high.frequency.value = spec.low;
  high.Q.value = .707;
  const low = ctx.createBiquadFilter();
  low.type = "lowpass";
  low.frequency.value = Math.min(spec.high, buf.sampleRate * .45);
  low.Q.value = .707;
  src.connect(high).connect(low).connect(ctx.destination);
  src.start();
  const filtered = await ctx.startRendering();
  return seamlessLoop(ctx, filtered, spec.prepared ? .15 : .6);
}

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

// A slow four-chord loop with soft detuned voices, rendered once offline.
async function lofiPad(sampleRate: number) {
  const seconds = 16;
  const ctx = new OfflineAudioContext(2, sampleRate * seconds, sampleRate);
  const out = ctx.createBiquadFilter();
  out.type = "lowpass";
  out.frequency.value = 850;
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
        o.type = detune < 0 ? "sine" : "triangle";
        o.frequency.value = hz(m);
        o.detune.value = detune;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, t0);
        g.gain.linearRampToValueAtTime(0.035, t0 + 0.8 + k * 0.08);
        g.gain.linearRampToValueAtTime(0.024, t0 + 3.2);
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
    bg.gain.linearRampToValueAtTime(0.065, t0 + 0.22);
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
  private chimeBus: GainNode | null = null;
  private channels = new Map<SoundId, Channel>();
  private levels: Record<SoundId, number> = levelsOf({});
  private masterLevel = 0.45;
  private playing = false;
  private wanted = false;
  private building: Promise<void> | null = null;
  private requested = new Set<SoundId>();
  private selectedMusic: MusicTrackId = DEFAULT_MUSIC_TRACK;
  private currentMusic: MusicPlayback | null = null;
  private pendingMusic: MusicTrackId | null = null;
  private musicEpoch = 0;

  /** Must be called from a click or key press (browser autoplay rules). */
  async play() {
    this.wanted = true;
    const pending = this.ensureContext();
    const ctx = this.ctx;
    if (!ctx) return;
    try {
      await Promise.all([ctx.resume(), pending]);
    } catch {
      return; // the page may have been closed while a sound was preparing
    }
    if (this.ctx !== ctx || !this.wanted || this.playing) return;
    this.playing = true;
    const g = this.master!.gain;
    g.cancelScheduledValues(ctx.currentTime);
    g.setValueAtTime(g.value, ctx.currentTime);
    g.linearRampToValueAtTime(masterGain(this.masterLevel), ctx.currentTime + FADE_IN);
  }

  stop() {
    this.wanted = false;
    if (!this.ctx || !this.playing) return;
    this.playing = false;
    const g = this.master!.gain;
    const now = this.ctx.currentTime;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(0, now + 1.2);
  }

  setMaster(v: number) {
    const level = unit(v);
    if (level === this.masterLevel) return;
    this.masterLevel = level;
    if (this.ctx && this.playing) {
      const g = this.master!.gain;
      g.cancelScheduledValues(this.ctx.currentTime);
      g.setTargetAtTime(masterGain(this.masterLevel), this.ctx.currentTime, .18);
    }
  }

  setLevels(levels: Record<SoundId, number>) {
    this.levels = { ...levels };
    if (!this.ctx) return;
    for (const [id, ch] of this.channels) ch.gain.gain.setTargetAtTime(ch.trim * layerGain(levels[id]), this.ctx.currentTime, 0.24);
    this.loadRecordings();
    this.loadMusic();
  }

  setMusicTrack(id: MusicTrackId) {
    const selected = musicTrack(id).id;
    if (selected === this.selectedMusic) return;
    this.selectedMusic = selected;
    // Ignore an older decode if the user selects multiple tracks quickly.
    this.musicEpoch++;
    this.pendingMusic = null;
    this.loadMusic();
  }

  private loadMusic() {
    const ctx = this.ctx;
    const id = this.selectedMusic;
    if (!ctx || !(this.levels.lofi > 0) || this.currentMusic?.id === id || this.pendingMusic === id) return;
    const track = musicTrack(id);
    const epoch = ++this.musicEpoch;
    this.pendingMusic = id;
    const pending = track.url
      ? fetch(track.url)
        .then((r) => r.ok ? r.arrayBuffer() : Promise.reject(new Error(`${track.url}: ${r.status}`)))
        .then((bytes) => ctx.decodeAudioData(bytes))
        .then((buf) => track.url.endsWith(".mp3") ? seamlessLoop(ctx, buf, .5) : buf)
      : lofiPad(ctx.sampleRate);

    void pending.then((buf) => {
      if (ctx !== this.ctx || epoch !== this.musicEpoch) return;
      this.pendingMusic = null;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      const trim = bufferTrim(buf, "lofi");
      const source = ctx.createBufferSource();
      source.buffer = buf;
      source.loop = true;
      source.connect(gain).connect(this.master!);
      source.start();
      const now = ctx.currentTime;
      // Crossfade rather than interrupting the timer with a click or loud transition.
      if (this.currentMusic) {
        const old = this.currentMusic;
        old.gain.gain.cancelScheduledValues(now);
        old.gain.gain.setTargetAtTime(0, now, .16);
        old.source.stop(now + 1);
      }
      gain.gain.setTargetAtTime(trim * layerGain(this.levels.lofi), now, .35);
      this.currentMusic = { id, source, gain, trim };
      this.channels.set("lofi", { gain, trim });
    }).catch(() => {
      if (ctx === this.ctx && epoch === this.musicEpoch) this.pendingMusic = null;
    });
  }

  /** Fetch each recording the first time its level goes above zero; it joins the mix once decoded. */
  private loadRecordings() {
    const ctx = this.ctx;
    if (!ctx) return;
    for (const [id, spec] of Object.entries(RECORDED) as [SoundId, Recording][]) {
      if (!(this.levels[id] > 0) || this.requested.has(id)) continue;
      this.requested.add(id);
      fetch(spec.url)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`${spec.url}: ${r.status}`))))
        .then((data) => ctx.decodeAudioData(data))
        .then((buf) => prepareRecording(buf, spec))
        .then((buf) => {
          if (this.ctx !== ctx) return;
          const gain = ctx.createGain();
          gain.gain.value = 0;
          const trim = bufferTrim(buf, id);
          const src = ctx.createBufferSource();
          src.buffer = buf;
          src.loop = true;
          src.connect(gain).connect(this.master!);
          // random start point so two sessions don't begin on the same raindrop
          src.start(0, Math.random() * buf.duration);
          gain.gain.setTargetAtTime(trim * layerGain(this.levels[id]), ctx.currentTime, 0.7);
          this.channels.set(id, { gain, trim });
        })
        .catch(() => this.requested.delete(id)); // try again on the next level change
    }
  }

  /** The end-of-session sound. Plays at its own level so it is heard even with sounds off. */
  async chime(kind: ChimeId = "wind") {
    if (kind === "off") return;
    const pending = this.ensureContext();
    const ctx = this.ctx;
    if (!ctx) return;
    try {
      await Promise.all([ctx.resume(), pending]);
    } catch {
      return;
    }
    if (ctx !== this.ctx) return;
    const ring = (f: number, at: number, peak: number, decay: number, type: OscillatorType = "sine") => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = f;
      const g = ctx.createGain();
      const t = ctx.currentTime + at;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
      o.connect(g).connect(this.chimeBus!);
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
      const notes = [784, 880, 1047, 1175, 1319, 1568];
      for (let i = 0; i < 6; i++) ring(notes[Math.floor(Math.random() * notes.length)], i * (0.12 + Math.random() * 0.18), 0.07, 2.8);
    }
  }

  private ensureContext() {
    if (this.ctx) return this.building ?? Promise.resolve();
    this.building = this.build().finally(() => { this.building = null; });
    return this.building;
  }

  dispose() {
    this.wanted = false;
    this.playing = false;
    const ctx = this.ctx;
    this.ctx = null;
    this.master = null;
    this.chimeBus = null;
    this.channels.clear();
    this.requested.clear();
    this.currentMusic = null;
    this.pendingMusic = null;
    this.musicEpoch++;
    if (ctx) void ctx.close().catch(() => {});
  }

  private async build() {
    const ctx = new AudioContext();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    // Multiple background layers share a gentle compressor to soften summed peaks.
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -18;
    compressor.knee.value = 12;
    compressor.ratio.value = 5;
    compressor.attack.value = .008;
    compressor.release.value = .28;
    this.master.connect(compressor).connect(ctx.destination);
    this.chimeBus = ctx.createGain();
    this.chimeBus.gain.value = CHIME_GAIN;
    this.chimeBus.connect(ctx.destination);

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
    const add = (id: SoundId, sources: AudioBufferSourceNode[], gain: GainNode, trim: number) => {
      gain.gain.value = trim * layerGain(this.levels[id]);
      gain.connect(this.master!);
      sources.forEach((s) => s.start());
      this.channels.set(id, { gain, trim });
    };

    const brownG = ctx.createGain();
    const brown = seamlessLoop(ctx, noise(ctx, 9, "brown"));
    add("brown", [loop(brown, filter("highpass", 35), filter("lowpass", 650), brownG)], brownG, bufferTrim(brown, "brown"));

    this.loadRecordings();
    this.loadMusic();
  }
}
