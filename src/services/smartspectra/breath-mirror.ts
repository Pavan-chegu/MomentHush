import type { WaveformPoint } from '@/types/metrics';

export const MIRROR_TIMEOUT_MS = 2500;

export function readBreathMirror(points: WaveformPoint[], rawMotion = false) {
  const newest = points.at(-1)?.timestampUs;
  if (newest === undefined) return;

  for (const channel of ['chest', 'abdomen'] as const) {
    const samples = points.filter((point) => point[channel] !== undefined);
    const latest = samples.at(-1);
    if (!latest || (!rawMotion && !latest[`${channel}Stable`]) || newest - latest.timestampUs > 1_000_000) continue;

    // Normalize relative motion in the recent trace. The SDK amplitude is in arbitrary units.
    const recent = samples
      .filter((point) => (rawMotion || point[`${channel}Stable`]) && latest.timestampUs - point.timestampUs <= 5_000_000)
      .map((point) => point[channel]!);
    if (recent.length < 8) continue;
    const min = Math.min(...recent);
    const max = Math.max(...recent);
    const range = max - min;
    if (!Number.isFinite(range) || range <= 0) continue;
    return { channel, level: (recent[recent.length - 1] - min) / range };
  }
}
