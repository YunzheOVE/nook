import type { MusicTrackId, SoundId } from "../core/schema.ts";
import { musicTrack } from "../lib/music-tracks.ts";
import type { AudioStatus } from "./types.ts";
import { bufferTrim, masterGain } from "./mix.ts";
import { connectLimiter } from "./limiter.ts";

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

function brownNoise(ctx: BaseAudioContext, seconds: number) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      d[i] = last * 3.2;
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



type SourceId = SoundId | "file";
type Selection = string | File;
type Voice = { source: AudioBufferSourceNode; gain: GainNode; trim: number; target: number };
type Slot = { selection: Selection; voice?: Voice; failed?: boolean };

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private bus: GainNode | null = null;
  private meter: AnalyserNode | null = null;
  private slots = new Map<SourceId, Slot>();
  private gains: Partial<Record<SourceId, number>> = {};
  private music: MusicTrackId = "cat-cafe";
  private file: File | null = null;
  private master = 0;
  private output = 0;
  private pending: Promise<void> | null = null;
  private onStatus: (status: AudioStatus) => void;
  private onLoad: (id: SourceId, ok: boolean) => void;

  constructor(onStatus: (status: AudioStatus) => void, onLoad: (id: SourceId, ok: boolean) => void) {
    this.onStatus = onStatus;
    this.onLoad = onLoad;
  }

  resume() {
    if (this.pending) return;
    try {
      if (!this.ctx || this.ctx.state === "closed") {
        const ctx = new AudioContext();
        const bus = ctx.createGain();
        bus.gain.value = 0;
        const meter = ctx.createAnalyser();
        connectLimiter(ctx, bus, meter);
        meter.connect(ctx.destination);
        this.slots.clear();
        this.ctx = ctx;
        this.bus = bus;
        this.output = 0;
        this.meter = meter;
        ctx.onstatechange = () => {
          if (ctx !== this.ctx || this.pending) return;
          this.onStatus(ctx.state === "running" ? "playing" : ctx.state === "closed" ? "failed" : "locked");
          this.refresh();
        };
      }
      const ctx = this.ctx;
      // Invoke resume synchronously within the user gesture.
      const attempt = ctx.resume();
      const timeout = setTimeout(() => {
        if (this.pending !== attempt || ctx.state === "running") return;
        this.pending = null;
        this.onStatus("failed");
      }, 2500);
      this.pending = attempt;
      void attempt.then(() => {
        if (this.pending !== attempt) return;
        this.pending = null;
        this.onStatus(ctx.state === "running" ? "playing" : "locked");
        this.refresh();
      }, () => {
        if (this.pending !== attempt) return;
        this.pending = null;
        this.onStatus("failed");
      }).finally(() => clearTimeout(timeout));
    } catch {
      this.onStatus("failed");
    }
  }

  setMix(master: number, gains: Partial<Record<SourceId, number>>, music: MusicTrackId, file: File | null) {
    this.master = masterGain(master);
    this.gains = gains;
    this.music = music;
    this.file = file;
    this.refresh();
  }

  retry(id: SourceId) {
    const slot = this.slots.get(id);
    if (!slot?.failed) return;
    const selection = id === "file" ? this.file : id === "lofi" ? this.music : id;
    if (selection) this.load(id, selection);
  }

  getMasterMeter() {
    return this.meter;
  }

  private refresh() {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== "running") return;
    const master = this.bus!.gain;
    const now = ctx.currentTime;
    if (this.master !== this.output) {
      const previous = this.output;
      this.output = this.master;
      master.cancelAndHoldAtTime(now);
      if (previous === 0) master.linearRampToValueAtTime(this.output, now + FADE_IN);
      else master.setTargetAtTime(this.output, now, this.output === 0 ? .16 : .3);
    }

    for (const [id, slot] of this.slots) {
      if (id === "file" && slot.selection !== this.file) {
        this.fadeOut(slot.voice);
        this.slots.delete(id);
      } else if (slot.voice) {
        this.setVoiceGain(slot.voice, this.gains[id] ?? 0);
      }
    }

    for (const [id, gain] of Object.entries(this.gains) as [SourceId, number][]) {
      const selection = id === "file" ? this.file : id === "lofi" ? this.music : id;
      if ((gain > 0 || id === "file") && selection && this.slots.get(id)?.selection !== selection) {
        this.load(id, selection);
      }
    }
  }

  private setVoiceGain(voice: Voice, gain: number) {
    const target = voice.trim * gain;
    if (voice.target === target) return;
    voice.target = target;
    voice.gain.gain.setTargetAtTime(target, this.ctx!.currentTime, .35);
  }

  private fadeOut(voice: Voice | undefined) {
    if (!voice) return;
    const now = this.ctx!.currentTime;
    voice.gain.gain.setTargetAtTime(0, now, .16);
    voice.source.stop(now + 1);
  }

  private load(id: SourceId, selection: Selection) {
    const ctx = this.ctx!;
    const slot: Slot = { selection, voice: this.slots.get(id)?.voice };
    this.slots.set(id, slot);
    void this.decode(ctx, id, selection).then((buffer) => {
      if (this.slots.get(id) !== slot) return;
      const trim = bufferTrim(buffer, id === "file" ? "lofi" : id);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      source.connect(gain).connect(this.bus!);
      source.onended = () => {
        source.disconnect();
        gain.disconnect();
      };
      source.start(0, id === "lofi" || id === "file" ? 0 : Math.random() * buffer.duration);
      this.fadeOut(slot.voice);
      slot.voice = { source, gain, trim, target: 0 };
      this.setVoiceGain(slot.voice, this.gains[id] ?? 0);
      this.onLoad(id, true);
    }).catch(() => {
      if (this.slots.get(id) !== slot) return;
      slot.failed = true;
      this.onLoad(id, false);
    });
  }

  private async decode(ctx: AudioContext, id: SourceId, selection: Selection) {
    if (typeof selection !== "string") {
      return seamlessLoop(ctx, await ctx.decodeAudioData(await selection.arrayBuffer()), .15);
    }
    if (id === "brown") {
      return prepareRecording(brownNoise(ctx, 9), { url: "", low: 35, high: 650 });
    }
    const spec = id === "file" ? undefined : RECORDED[id];
    const url = id === "lofi" ? musicTrack(selection).url : spec?.url;
    if (!url) return lofiPad(ctx.sampleRate);

    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url}: ${response.status}`);
    const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
    if (spec) return prepareRecording(buffer, spec);
    return url.endsWith(".mp3") ? seamlessLoop(ctx, buffer, .5) : buffer;
  }
}
