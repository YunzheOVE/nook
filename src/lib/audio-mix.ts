import type { SoundId } from "../config";

/** Leave headroom for several simultaneous ambient layers, even at 100%. */
export const MASTER_CEILING = 0.55;
export const LAYER_PEAK_CEILING = 0.28;
export const CHIME_GAIN = 0.42;

export function unit(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0;
}

export function masterGain(value: number): number {
  return MASTER_CEILING * unit(value) ** 1.35;
}

export function layerGain(value: number): number {
  return unit(value) ** 1.1;
}

export function customAudioGain(master: number, volume: number): number {
  return masterGain(master) * layerGain(volume);
}

/** Targets are RMS amplitudes, not the slider positions. Softer textures stay in the background. */
export const MIX_TARGETS: Record<SoundId, number> = {
  rain: .105,
  fire: .078,
  cafe: .072,
  wind: .072,
  train: .080,
  crickets: .044,
  brown: .080,
  lofi: .070,
};

/** Restrict both average energy and transient peaks; don't massively amplify near-silent clips. */
export function sourceTrim(rms: number, peak: number, target: number): number {
  if (!Number.isFinite(rms) || !Number.isFinite(peak) || rms <= 0 || peak <= 0) return 0;
  return Math.min(2.5, target / rms, LAYER_PEAK_CEILING / peak);
}

type MeterBuffer = Pick<AudioBuffer, "numberOfChannels" | "length" | "getChannelData">;

export function meterBuffer(buffer: MeterBuffer) {
  let energy = 0;
  let peak = 0;
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < data.length; i++) {
      const value = data[i];
      energy += value * value;
      peak = Math.max(peak, Math.abs(value));
    }
  }
  return { rms: Math.sqrt(energy / Math.max(1, buffer.length * buffer.numberOfChannels)), peak };
}

export function bufferTrim(buffer: MeterBuffer, id: SoundId): number {
  const { rms, peak } = meterBuffer(buffer);
  return sourceTrim(rms, peak, MIX_TARGETS[id]);
}
