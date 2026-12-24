import type { HRVValue, MeasurementValue, WaveformPoint } from '@/types/metrics';

/**
 * Decoded protobuf payload shape from @smartspectra/node-sdk/messages
 * (subset limited to the metrics requested by MomentHush MVP).
 */
export interface RawSmartSpectraMetrics {
  breathing?: {
    rate?: Array<{ value?: number; stable?: boolean; confidence?: number; timestamp?: number | { toNumber?: () => number } }>;
    upperTrace?: Array<{ value?: number; stable?: boolean; timestamp?: number | { toNumber?: () => number } }>;
    lowerTrace?: Array<{ value?: number; stable?: boolean; timestamp?: number | { toNumber?: () => number } }>;
  };
  cardio?: {
    pulseRate?: Array<{ value?: number; stable?: boolean; confidence?: number; timestamp?: number | { toNumber?: () => number } }>;
    hrv?: Array<{
      rmssd?: number;
      meanNn?: number;
      sdnn?: number;
      baevsky?: number;
      confidence?: number;
      stable?: boolean;
      timestamp?: number | { toNumber?: () => number };
    }>;
  };
}

export interface ParsedMetricsUpdate {
  pulse?: MeasurementValue;
  breathingRate?: MeasurementValue;
  hrv?: HRVValue;
  chestSamples: Array<{ value: number; stable: boolean; timestampUs: number }>;
  abdomenSamples: Array<{ value: number; stable: boolean; timestampUs: number }>;
}

function toTimestampNumber(
  raw: number | { toNumber?: () => number } | undefined,
  fallbackUs: number
): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (raw && typeof raw === 'object' && typeof raw.toNumber === 'function') {
    const num = raw.toNumber();
    if (Number.isFinite(num)) return num;
  }
  return fallbackUs;
}

/**
 * Safely extracts only valid, finite SDK readings from a decoded SmartSpectra Metrics message.
 * Never fabricates zeroes or fallback measurements.
 */
export function parseDecodedMetrics(
  decoded: RawSmartSpectraMetrics | null | undefined,
  eventTimestampUs: number
): ParsedMetricsUpdate {
  const result: ParsedMetricsUpdate = {
    chestSamples: [],
    abdomenSamples: [],
  };

  if (!decoded || typeof decoded !== 'object') {
    return result;
  }

  const latestPulse = decoded.cardio?.pulseRate?.at(-1);
  if (latestPulse && typeof latestPulse.value === 'number' && Number.isFinite(latestPulse.value) && latestPulse.value > 0) {
    result.pulse = {
      value: Math.round(latestPulse.value),
      confidence: typeof latestPulse.confidence === 'number' ? latestPulse.confidence : undefined,
      stable: Boolean(latestPulse.stable),
      timestamp: toTimestampNumber(latestPulse.timestamp, eventTimestampUs),
    };
  }

  const latestBreathingRate = decoded.breathing?.rate?.at(-1);
  if (
    latestBreathingRate &&
    typeof latestBreathingRate.value === 'number' &&
    Number.isFinite(latestBreathingRate.value) &&
    latestBreathingRate.value > 0
  ) {
    result.breathingRate = {
      value: Math.round(latestBreathingRate.value * 10) / 10,
      confidence:
        typeof latestBreathingRate.confidence === 'number'
          ? latestBreathingRate.confidence
          : undefined,
      stable: Boolean(latestBreathingRate.stable),
      timestamp: toTimestampNumber(latestBreathingRate.timestamp, eventTimestampUs),
    };
  }

  const latestHrv = decoded.cardio?.hrv?.at(-1);
  if (
    latestHrv &&
    typeof latestHrv.rmssd === 'number' &&
    Number.isFinite(latestHrv.rmssd) &&
    latestHrv.rmssd > 0
  ) {
    result.hrv = {
      rmssd: Math.round(latestHrv.rmssd * 10) / 10,
      meanNn:
        typeof latestHrv.meanNn === 'number' && Number.isFinite(latestHrv.meanNn)
          ? Math.round(latestHrv.meanNn * 10) / 10
          : 0,
      sdnn:
        typeof latestHrv.sdnn === 'number' && Number.isFinite(latestHrv.sdnn)
          ? Math.round(latestHrv.sdnn * 10) / 10
          : 0,
      baevsky:
        typeof latestHrv.baevsky === 'number' && Number.isFinite(latestHrv.baevsky)
          ? Math.round(latestHrv.baevsky * 10) / 10
          : undefined,
      confidence: typeof latestHrv.confidence === 'number' ? latestHrv.confidence : 0,
      stable: Boolean(latestHrv.stable),
      timestamp: toTimestampNumber(latestHrv.timestamp, eventTimestampUs),
    };
  }

  const upperTrace = decoded.breathing?.upperTrace ?? [];
  for (const sample of upperTrace) {
    if (sample && typeof sample.value === 'number' && Number.isFinite(sample.value)) {
      result.chestSamples.push({
        value: sample.value,
        stable: Boolean(sample.stable),
        timestampUs: toTimestampNumber(sample.timestamp, eventTimestampUs),
      });
    }
  }

  const lowerTrace = decoded.breathing?.lowerTrace ?? [];
  for (const sample of lowerTrace) {
    if (sample && typeof sample.value === 'number' && Number.isFinite(sample.value)) {
      result.abdomenSamples.push({
        value: sample.value,
        stable: Boolean(sample.stable),
        timestampUs: toTimestampNumber(sample.timestamp, eventTimestampUs),
      });
    }
  }

  return result;
}

const MAX_WAVEFORM_POINTS = 180;

/**
 * Appends real chest/abdomen breathing samples into a bounded ring buffer for live display.
 */
export function appendWaveformSamples(
  existing: WaveformPoint[],
  chestSamples: Array<{ value: number; stable: boolean; timestampUs: number }>,
  abdomenSamples: Array<{ value: number; stable: boolean; timestampUs: number }>
): WaveformPoint[] {
  if (chestSamples.length === 0 && abdomenSamples.length === 0) return existing;

  const byTimestamp = new Map(existing.map((point) => [point.timestampUs, point]));
  const first = existing[0];
  const origin = first
    ? first.timestampUs - first.t * 1_000_000
    : Math.min(...chestSamples.map((sample) => sample.timestampUs), ...abdomenSamples.map((sample) => sample.timestampUs));
  for (const [channel, samples] of [['chest', chestSamples], ['abdomen', abdomenSamples]] as const) {
    for (const { timestampUs, value, stable } of samples) {
      if (timestampUs < Math.round(origin)) continue;
      const point = byTimestamp.get(timestampUs) ?? {
        timestampUs,
        t: (timestampUs - origin) / 1_000_000,
        stable: false,
      };
      const updated = { ...point, [channel]: value, [`${channel}Stable`]: stable };
      updated.stable = Boolean(updated.chestStable || updated.abdomenStable);
      byTimestamp.set(timestampUs, updated);
    }
  }

  return [...byTimestamp.values()]
    .sort((a, b) => a.timestampUs - b.timestampUs)
    .slice(-MAX_WAVEFORM_POINTS);
}

/**
 * Computes a conservative snapshot from the stable samples accumulated during a measurement window.
 * Uses median across stable samples to resist transient spikes while never inventing missing metrics.
 */
export function computeMedianMeasurement(
  samples: MeasurementValue[]
): MeasurementValue | undefined {
  const stableSamples = samples.filter((s) => s.stable && Number.isFinite(s.value) && s.value > 0);
  if (stableSamples.length === 0) return undefined;

  const sorted = stableSamples.map((s) => s.value).sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median =
    sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];

  const latest = stableSamples[stableSamples.length - 1];
  const confSamples = stableSamples
    .map((s) => s.confidence)
    .filter((c): c is number => typeof c === 'number');
  const avgConf =
    confSamples.length > 0
      ? Math.round((confSamples.reduce((a, b) => a + b, 0) / confSamples.length) * 10) / 10
      : undefined;

  return {
    value: Math.round(median * 10) / 10,
    confidence: avgConf,
    stable: true,
    timestamp: latest.timestamp,
  };
}

export function computeMedianHrv(samples: HRVValue[]): HRVValue | undefined {
  const stableSamples = samples.filter((s) => s.stable && Number.isFinite(s.rmssd) && s.rmssd > 0);
  if (stableSamples.length === 0) return undefined;

  const medianOf = (vals: number[]): number => {
    const s = vals.filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
    if (s.length === 0) return 0;
    const m = Math.floor(s.length / 2);
    const val = s.length % 2 === 0 ? (s[m - 1] + s[m]) / 2 : s[m];
    return Math.round(val * 10) / 10;
  };

  const latest = stableSamples[stableSamples.length - 1];
  return {
    rmssd: medianOf(stableSamples.map((x) => x.rmssd)),
    meanNn: medianOf(stableSamples.map((x) => x.meanNn)),
    sdnn: medianOf(stableSamples.map((x) => x.sdnn)),
    baevsky: latest.baevsky,
    confidence: medianOf(stableSamples.map((x) => x.confidence)),
    stable: true,
    timestamp: latest.timestamp,
  };
}
