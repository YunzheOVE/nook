export const LIMITER_CEILING = 10 ** (-1 / 20);

export function connectLimiter(context: BaseAudioContext, input: AudioNode, output: AudioNode) {
  const compressor = context.createDynamicsCompressor();
  compressor.threshold.value = -1;
  compressor.knee.value = 0;
  compressor.ratio.value = 20;
  compressor.attack.value = 0;
  compressor.release.value = .15;

  // The compressor smooths peaks. The shaper enforces the sample ceiling during attack.
  const ceiling = context.createWaveShaper();
  ceiling.curve = Float32Array.from({ length: 1025 }, (_, i) =>
    Math.max(-LIMITER_CEILING, Math.min(LIMITER_CEILING, i / 512 - 1)));
  input.connect(compressor).connect(ceiling).connect(output);
}
