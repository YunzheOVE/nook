const SAMPLE_MS = 5_000;

export type FrameQuality = Readonly<{
  dpr: number;
  /** Zero selects a still that the caller refreshes as the story changes. */
  fps: 30 | 15 | 0;
}>;

export function createGovernor(deviceDpr: number) {
  let quality: FrameQuality = { dpr: Math.min(deviceDpr, 2), fps: 30 };
  const draws: number[] = [];
  let elapsed = 0;

  function clearSamples() {
    draws.length = 0;
    elapsed = 0;
  }

  return {
    get quality() {
      return quality;
    },
    clearSamples,
    /** Measure draw work separately from the time between rendered frames. */
    record(drawMs: number, elapsedMs: number): FrameQuality {
      if (quality.fps === 0) return quality;
      draws.push(drawMs);
      elapsed += elapsedMs;
      if (elapsed < SAMPLE_MS) return quality;

      draws.sort((a, b) => a - b);
      const median = (draws[Math.floor((draws.length - 1) / 2)] + draws[Math.floor(draws.length / 2)]) / 2;
      const p95 = draws[Math.ceil(draws.length * 0.95) - 1];
      clearSamples();
      if (median <= 6 && p95 <= 12) return quality;

      if (quality.dpr > 1.5) quality = { dpr: 1.5, fps: 30 };
      else if (quality.dpr > 1) quality = { dpr: 1, fps: 30 };
      else quality = { dpr: quality.dpr, fps: quality.fps === 30 ? 15 : 0 };
      return quality;
    },
  };
}
