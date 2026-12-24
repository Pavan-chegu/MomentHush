import { describe, expect, it } from 'vitest';
import {
  buildMetricComparisons,
  generateSessionNotes,
} from '@/services/session/comparison';

describe('session comparison rules', () => {
  it('compares only reliable metrics present in both snapshots', () => {
    const comparisons = buildMetricComparisons(
      {
        capturedAt: '2026-12-19T10:00:00Z',
        durationSeconds: 60,
        pulseRate: { value: 84, stable: true, confidence: 70, timestamp: 1 },
        breathingRate: { value: 18, stable: true, confidence: 65, timestamp: 1 },
        signalStatus: 'AVAILABLE',
      },
      {
        capturedAt: '2026-12-19T10:03:00Z',
        durationSeconds: 60,
        pulseRate: { value: 78, stable: true, confidence: 72, timestamp: 2 },
        breathingRate: { value: 15, stable: false, confidence: 20, timestamp: 2 },
        signalStatus: 'AVAILABLE',
      }
    );

    const pulse = comparisons.find((c) => c.key === 'pulseRate')!;
    const breathing = comparisons.find((c) => c.key === 'breathingRate')!;

    expect(pulse.comparable).toBe(true);
    expect(pulse.delta).toBe(-6);
    expect(breathing.comparable).toBe(false);
    expect(breathing.after).toBeUndefined();
    expect(breathing.delta).toBeUndefined();
  });

  it('produces neutral descriptive notes without claiming confidence or anxiety', () => {
    const comparisons = buildMetricComparisons(
      {
        capturedAt: '2026-12-19T10:00:00Z',
        durationSeconds: 60,
        pulseRate: { value: 86, stable: true, confidence: 70, timestamp: 1 },
        breathingRate: { value: 19, stable: true, confidence: 65, timestamp: 1 },
        signalStatus: 'AVAILABLE',
      },
      {
        capturedAt: '2026-12-19T10:03:00Z',
        durationSeconds: 60,
        pulseRate: { value: 78, stable: true, confidence: 72, timestamp: 2 },
        breathingRate: { value: 15, stable: true, confidence: 68, timestamp: 2 },
        signalStatus: 'AVAILABLE',
      }
    );

    const notes = generateSessionNotes({
      comparisons,
      selfBefore: 2,
      selfAfter: 4,
      isTimerOnly: false,
    });

    const combined = notes.join(' ').toLowerCase();
    expect(combined).toContain('86 to 78 bpm');
    expect(combined).toContain('19 to 15 breaths/min');
    expect(combined).toContain('self-assessment');
    expect(combined).not.toContain('confident');
    expect(combined).not.toContain('anxiety');
    expect(combined).not.toContain('calmer');
  });
});
