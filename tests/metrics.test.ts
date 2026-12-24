import { describe, expect, it } from 'vitest';
import {
  appendWaveformSamples,
  computeMedianHrv,
  computeMedianMeasurement,
  parseDecodedMetrics,
} from '@/services/smartspectra/metrics';

describe('smartspectra metrics helpers', () => {
  it('extracts valid pulse, breathing rate, HRV, and waveforms without fabricating zeroes', () => {
    const parsed = parseDecodedMetrics(
      {
        cardio: {
          pulseRate: [{ value: 74.6, stable: true, confidence: 62, timestamp: 1000 }],
          hrv: [{ rmssd: 42.34, meanNn: 810.2, sdnn: 51.8, confidence: 58, stable: true, timestamp: 1000 }],
        },
        breathing: {
          rate: [{ value: 14.23, stable: true, confidence: 68, timestamp: 1000 }],
          upperTrace: [{ value: 0.45, stable: true, timestamp: 1000 }],
          lowerTrace: [{ value: 0.31, stable: true, timestamp: 1000 }],
        },
      },
      999
    );

    expect(parsed.pulse?.value).toBe(75);
    expect(parsed.breathingRate?.value).toBe(14.2);
    expect(parsed.hrv?.rmssd).toBe(42.3);
    expect(parsed.chestSamples).toHaveLength(1);
    expect(parsed.abdomenSamples).toHaveLength(1);
  });

  it('ignores empty or zero values instead of producing fake defaults', () => {
    const parsed = parseDecodedMetrics(
      {
        cardio: {
          pulseRate: [{ value: 0, stable: false, confidence: 0, timestamp: 1000 }],
        },
      },
      1000
    );

    expect(parsed.pulse).toBeUndefined();
    expect(parsed.breathingRate).toBeUndefined();
    expect(parsed.hrv).toBeUndefined();
  });

  it('computes median strictly from stable samples', () => {
    const median = computeMedianMeasurement([
      { value: 99, stable: false, timestamp: 1 },
      { value: 70, stable: true, confidence: 60, timestamp: 2 },
      { value: 74, stable: true, confidence: 70, timestamp: 3 },
      { value: 72, stable: true, confidence: 80, timestamp: 4 },
    ]);

    expect(median?.value).toBe(72);
    expect(median?.confidence).toBe(70);
  });

  it('returns undefined median HRV if no stable HRV samples exist', () => {
    const hrv = computeMedianHrv([
      { rmssd: 38, meanNn: 800, sdnn: 40, confidence: 30, stable: false, timestamp: 1 },
    ]);
    expect(hrv).toBeUndefined();
  });

  it('bounds live waveform buffer and deduplicates matching timestamps', () => {
    let buf = appendWaveformSamples(
      [],
      [{ value: 1, stable: true, timestampUs: 100 }],
      [{ value: 2, stable: true, timestampUs: 100 }]
    );
    buf = appendWaveformSamples(
      buf,
      [{ value: 1.5, stable: true, timestampUs: 100 }],
      [{ value: 2.5, stable: true, timestampUs: 100 }]
    );
    expect(buf).toHaveLength(1);
    expect(buf[0].chest).toBe(1.5);
  });
});
