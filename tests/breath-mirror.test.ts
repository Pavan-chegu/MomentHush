import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { BreathMirror } from '@/features/breathing/BreathMirror';
import { readBreathMirror } from '@/services/smartspectra/breath-mirror';
import { appendWaveformSamples } from '@/services/smartspectra/metrics';
import { collectPhaseSample, isCaptureClear } from '@/services/smartspectra/signal-quality';
import { PROCESSING_STATUS, VALIDATION_CODES } from '@/utils/constants';
import type { LiveMetricsState } from '@/types/metrics';

const trace = (values: number[], offset = 0, stable = true) =>
  values.map((value, index) => ({ value, stable, timestampUs: (index + 1) * 100_000 + offset }));

describe('Breath Mirror', () => {
  it('uses the latest relative movement and preserves separate trace timestamps', () => {
    const points = appendWaveformSamples([], trace([0, 1, 2, 3, 4, 3, 2, 1]), trace([8], 14_000));
    expect(points[0].abdomen).toBeUndefined();
    expect(points[1].chest).toBeUndefined();
    expect(points[1].t).toBeCloseTo(0.014);
    expect(readBreathMirror(points)).toEqual({ channel: 'chest', level: 0.25 });
  });

  it('falls back to the abdomen and suppresses flat or unsettled traces', () => {
    const values = [0, 1, 2, 3, 4, 3, 2, 1];
    const raw = appendWaveformSamples([], trace(values, 0, false), []);
    expect(readBreathMirror(raw)).toBeUndefined();
    expect(readBreathMirror(raw, true)).toEqual({ channel: 'chest', level: 0.25 });
    expect(readBreathMirror(appendWaveformSamples([], trace(Array(8).fill(2), 0, false), []), true)).toBeUndefined();
    const points = appendWaveformSamples([], trace(values, 0, false), trace(values));
    expect(readBreathMirror(points)).toEqual({ channel: 'abdomen', level: 0.25 });
    expect(readBreathMirror(appendWaveformSamples([], trace(Array(8).fill(2)), []))).toBeUndefined();
    expect(readBreathMirror(appendWaveformSamples([], trace(values.slice(0, 4)), []))).toBeUndefined();
  });

  it('shows tracking, pauses on a framing loss or stale trace, and resumes on fresh samples', () => {
    const live: LiveMetricsState = {
      processingStatus: PROCESSING_STATUS.kRunning,
      processingLabel: 'Running',
      validationCode: VALIDATION_CODES.kOk,
      validationHint: 'Camera is clear',
      overallQuality: 'AVAILABLE',
      chestStable: true,
      abdomenStable: false,
      waveform: appendWaveformSamples([], trace([0, 1, 2, 3, 4, 3, 2, 1]), []),
      sampleCount: 8,
      lastTraceAt: Date.now(),
    };
    const render = (update: Partial<LiveMetricsState>) =>
      renderToStaticMarkup(createElement(BreathMirror, { live: { ...live, ...update }, reducedMotion: true }));

    expect(render({})).toContain('>Tracking</span>');
    expect(renderToStaticMarkup(createElement(BreathMirror, {
      live, reducedMotion: true, cameraActive: false,
    }))).toContain('>Camera off</span>');
    const noFace = render({
      validationCode: VALIDATION_CODES.kNoFaceFound,
      overallQuality: 'LOW_QUALITY',
      validationHint: 'Move back into view',
    });
    expect(noFace).toContain('>Tracking paused</span>');
    expect(noFace).toContain('Move back into view');
    expect(render({ lastTraceAt: Date.now() - 3_000 })).toContain('>Tracking paused</span>');
    expect(render({ lastTraceAt: Date.now() })).toContain('>Tracking</span>');
  });
});

describe('phase capture', () => {
  it('requires running, clear validation before using new metrics', () => {
    expect(isCaptureClear(PROCESSING_STATUS.kRunning, VALIDATION_CODES.kOk)).toBe(true);
    expect(isCaptureClear(PROCESSING_STATUS.kRunning, VALIDATION_CODES.kNoFaceFound)).toBe(false);
    expect(isCaptureClear(PROCESSING_STATUS.kStopping, VALIDATION_CODES.kOk)).toBe(false);
  });

  it('filters out early, unstable, and repeated SDK samples', () => {
    const startMs = 1_000;
    const sample = { value: 12, timestamp: 31_000_000, stable: true };
    expect(collectPhaseSample([], sample, undefined, 30)).toEqual([]);
    expect(collectPhaseSample([], { ...sample, timestamp: sample.timestamp - 1 }, startMs, 30)).toEqual([]);
    expect(collectPhaseSample([], { ...sample, stable: false }, startMs, 30)).toEqual([]);
    const accepted = collectPhaseSample([], sample, startMs, 30);
    expect(accepted).toEqual([sample]);
    expect(collectPhaseSample(accepted, sample, startMs, 30)).toBe(accepted);
  });
});
