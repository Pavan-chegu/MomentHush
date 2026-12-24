import { describe, expect, it } from 'vitest';
import {
  buildReadinessTrends,
  buildVitalsTrends,
  computeHistoryStats,
} from '@/services/session/trends';
import { formatSessionSummaryMarkdown } from '@/utils/export';
import type { PreparationSession } from '@/types/session';

const sampleSessions: PreparationSession[] = [
  {
    id: 's2',
    scenario: 'INTERVIEW',
    mode: 'BIOMETRIC',
    startedAt: '2026-12-19T11:00:00Z',
    consentAccepted: true,
    selfAssessmentBefore: 2,
    selfAssessmentAfter: 4,
    exerciseType: 'GUIDED_SLOW',
    exerciseDurationSeconds: 120,
    baseline: {
      capturedAt: '2026-12-19T11:01:00Z',
      durationSeconds: 60,
      pulseRate: { value: 84, stable: true, confidence: 70, timestamp: 1 },
      breathingRate: { value: 18, stable: true, confidence: 65, timestamp: 1 },
      signalStatus: 'AVAILABLE',
    },
    postExercise: {
      capturedAt: '2026-12-19T11:04:00Z',
      durationSeconds: 60,
      pulseRate: { value: 78, stable: true, confidence: 72, timestamp: 2 },
      breathingRate: { value: 15, stable: false, confidence: 25, timestamp: 2 },
      signalStatus: 'AVAILABLE',
    },
    status: 'COMPLETED',
  },
  {
    id: 's1',
    scenario: 'PRESENTATION',
    mode: 'TIMER_ONLY',
    startedAt: '2026-12-18T09:00:00Z',
    consentAccepted: false,
    selfAssessmentBefore: 3,
    selfAssessmentAfter: 4,
    exerciseType: 'GENTLE_BREATHING',
    exerciseDurationSeconds: 90,
    status: 'COMPLETED',
  },
];

describe('historical trends & export', () => {
  it('sorts readiness trends chronologically without inventing missing points', () => {
    const trends = buildReadinessTrends(sampleSessions);
    expect(trends).toHaveLength(2);
    expect(trends[0].scenario).toBe('Presentation');
    expect(trends[0].before).toBe(3);
    expect(trends[1].scenario).toBe('Interview');
    expect(trends[1].after).toBe(4);
  });

  it('keeps unstable vitals as null instead of zero', () => {
    const vitals = buildVitalsTrends(sampleSessions);
    expect(vitals).toHaveLength(1);
    expect(vitals[0].pulseBefore).toBe(84);
    expect(vitals[0].pulseAfter).toBe(78);
    expect(vitals[0].breathingBefore).toBe(18);
    expect(vitals[0].breathingAfter).toBeNull();
  });

  it('computes descriptive history summary stats', () => {
    const stats = computeHistoryStats(sampleSessions);
    expect(stats.totalSessions).toBe(2);
    expect(stats.biometricSessions).toBe(1);
    expect(stats.timerOnlySessions).toBe(1);
    expect(stats.avgReadinessBefore).toBe(2.5);
    expect(stats.avgReadinessAfter).toBe(4);
  });

  it('exports a clean markdown summary excluding unstable comparisons and emotional claims', () => {
    const md = formatSessionSummaryMarkdown(sampleSessions[0]);
    expect(md).toContain('# MomentHush Session Summary');
    expect(md).toContain('| Pulse rate (BPM) | 84 | 78 | -6 BPM |');
    expect(md).toContain('Unavailable');
    expect(md.toLowerCase()).not.toContain('more confident');
  });
});
