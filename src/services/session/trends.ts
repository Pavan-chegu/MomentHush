import type { PreparationScenario, PreparationSession } from '@/types/session';
import { getScenarioDefinition } from '@/utils/constants';

export interface ReadinessTrendPoint {
  index: number;
  label: string;
  dateShort: string;
  scenario: string;
  before: number | null;
  after: number | null;
}

export interface VitalsTrendPoint {
  index: number;
  label: string;
  dateShort: string;
  scenario: string;
  pulseBefore: number | null;
  pulseAfter: number | null;
  breathingBefore: number | null;
  breathingAfter: number | null;
}

export interface HistorySummaryStats {
  totalSessions: number;
  biometricSessions: number;
  timerOnlySessions: number;
  warmupOnlySessions: number;
  warmUpsCompleted: number;
  favoriteScenarioLabel: string | null;
  readinessSamples: number;
  avgReadinessBefore: number | null;
  avgReadinessAfter: number | null;
}

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

/**
 * Builds chronological trend points for saved sessions (FR-021).
 * Missing values remain `null` — never interpolated or defaulted to 0.
 */
export function buildReadinessTrends(
  sessions: PreparationSession[]
): ReadinessTrendPoint[] {
  const chronological = [...sessions].sort(
    (a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime()
  );

  return chronological
    .filter(
      (s) =>
        typeof s.selfAssessmentBefore === 'number' ||
        typeof s.selfAssessmentAfter === 'number'
    )
    .map((s, idx) => ({
      index: idx + 1,
      label: `#${idx + 1} (${formatShortDate(s.startedAt)})`,
      dateShort: formatShortDate(s.startedAt),
      scenario: getScenarioDefinition(s.scenario).shortLabel,
      before: typeof s.selfAssessmentBefore === 'number' ? s.selfAssessmentBefore : null,
      after: typeof s.selfAssessmentAfter === 'number' ? s.selfAssessmentAfter : null,
    }));
}

export function buildVitalsTrends(
  sessions: PreparationSession[]
): VitalsTrendPoint[] {
  const chronological = [...sessions].sort(
    (a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime()
  );

  return chronological
    .filter((s) => s.mode === 'BIOMETRIC')
    .filter(
      (s) =>
        s.baseline?.pulseRate?.stable ||
        s.postExercise?.pulseRate?.stable ||
        s.baseline?.breathingRate?.stable ||
        s.postExercise?.breathingRate?.stable
    )
    .map((s, idx) => ({
      index: idx + 1,
      label: `#${idx + 1} (${formatShortDate(s.startedAt)})`,
      dateShort: formatShortDate(s.startedAt),
      scenario: getScenarioDefinition(s.scenario).shortLabel,
      pulseBefore: s.baseline?.pulseRate?.stable
        ? Math.round(s.baseline.pulseRate.value)
        : null,
      pulseAfter: s.postExercise?.pulseRate?.stable
        ? Math.round(s.postExercise.pulseRate.value)
        : null,
      breathingBefore: s.baseline?.breathingRate?.stable
        ? Math.round(s.baseline.breathingRate.value * 10) / 10
        : null,
      breathingAfter: s.postExercise?.breathingRate?.stable
        ? Math.round(s.postExercise.breathingRate.value * 10) / 10
        : null,
    }));
}

export function computeHistoryStats(
  sessions: PreparationSession[]
): HistorySummaryStats {
  const biometricSessions = sessions.filter((s) => s.mode === 'BIOMETRIC').length;
  const warmupOnlySessions = sessions.filter((s) => s.mode === 'WARMUP_ONLY').length;
  const timerOnlySessions = sessions.length - biometricSessions - warmupOnlySessions;
  const warmUpsCompleted = sessions.filter((s) => Boolean(s.warmUp)).length;

  const scenarioCounts = new Map<PreparationScenario, number>();
  for (const s of sessions) {
    scenarioCounts.set(s.scenario, (scenarioCounts.get(s.scenario) ?? 0) + 1);
  }

  let favoriteScenario: PreparationScenario | null = null;
  let maxCount = 0;
  for (const [scenario, count] of scenarioCounts.entries()) {
    if (count > maxCount) {
      maxCount = count;
      favoriteScenario = scenario;
    }
  }

  const pairedReadiness = sessions.filter(
    (s) =>
      typeof s.selfAssessmentBefore === 'number' &&
      typeof s.selfAssessmentAfter === 'number'
  );

  const avg = (nums: number[]): number | null => {
    if (nums.length === 0) return null;
    return Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10;
  };

  return {
    totalSessions: sessions.length,
    biometricSessions,
    timerOnlySessions,
    warmupOnlySessions,
    warmUpsCompleted,
    favoriteScenarioLabel: favoriteScenario
      ? getScenarioDefinition(favoriteScenario).label
      : null,
    readinessSamples: pairedReadiness.length,
    avgReadinessBefore: avg(pairedReadiness.map((s) => s.selfAssessmentBefore!)),
    avgReadinessAfter: avg(pairedReadiness.map((s) => s.selfAssessmentAfter!)),
  };
}
