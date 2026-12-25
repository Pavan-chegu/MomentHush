import type { PreparationSession } from '@/types/session';
import {
  buildMetricComparisons,
  formatDelta,
  generateSessionNotes,
} from '@/services/session/comparison';
import {
  getExerciseDefinition,
  getScenarioDefinition,
  READINESS_LABELS,
} from '@/utils/constants';
import { formatSessionDate } from '@/utils/format';
import { CLARITY_LABELS } from '@/utils/warmup-prompts';

/**
 * Generates a clean local Markdown summary for FR-022 (never contains video or raw waveforms).
 */
export function formatSessionSummaryMarkdown(session: PreparationSession): string {
  const scenario = getScenarioDefinition(session.scenario);
  const exercise = getExerciseDefinition(session.exerciseType ?? 'GUIDED_SLOW');
  const isTimerOnly = session.mode === 'TIMER_ONLY';
  const isWarmUpOnly = session.mode === 'WARMUP_ONLY';
  const comparisons = buildMetricComparisons(session.baseline, session.postExercise);
  const notes = generateSessionNotes({
    comparisons,
    selfBefore: session.selfAssessmentBefore,
    selfAfter: session.selfAssessmentAfter,
    isTimerOnly: isTimerOnly || isWarmUpOnly,
  });

  const modeLabel = isWarmUpOnly
    ? 'Spoken warm-up only (no camera/mic)'
    : isTimerOnly
    ? 'Breathing timer only'
    : 'SmartSpectra biometric session';

  const lines: string[] = [
    `# MomentHush Session Summary`,
    ``,
    `- **Moment:** ${scenario.label}`,
    `- **Date:** ${formatSessionDate(session.startedAt)}`,
    `- **Mode:** ${modeLabel}`,
  ];

  if (!isWarmUpOnly) {
    lines.push(`- **Exercise:** ${exercise.label} (${session.exerciseDurationSeconds ?? 0}s)`);
  }
  lines.push(``);

  if (!isTimerOnly && !isWarmUpOnly) {
    lines.push(`## Physiological Snapshot`);
    lines.push(``);
    lines.push(`| Signal | Before | After | Change |`);
    lines.push(`| --- | ---: | ---: | ---: |`);
    for (const row of comparisons) {
      lines.push(
        `| ${row.label} (${row.unit}) | ${row.before ?? '—'} | ${row.after ?? '—'} | ${
          row.comparable ? formatDelta(row.delta, row.unit) : 'Unavailable'
        } |`
      );
    }
    lines.push(``);
  }

  if (!isWarmUpOnly) {
    lines.push(`## Self-Assessment (Subjective)`);
    lines.push(``);
    lines.push(
      `- **Before:** ${
        session.selfAssessmentBefore
          ? `${session.selfAssessmentBefore} / 5 (${READINESS_LABELS[session.selfAssessmentBefore]})`
          : '—'
      }`
    );
    lines.push(
      `- **After:** ${
        session.selfAssessmentAfter
          ? `${session.selfAssessmentAfter} / 5 (${READINESS_LABELS[session.selfAssessmentAfter]})`
          : '—'
      }`
    );
    lines.push(``);
  }

  if (session.warmUp) {
    lines.push(`## Optional Warm-Up Practice (No Recording)`);
    lines.push(``);
    lines.push(`- **Prompt:** ${session.warmUp.promptText}`);
    lines.push(`- **Duration:** ${session.warmUp.durationSeconds}s`);
    lines.push(
      `- **Self-rated clarity:** ${
        session.warmUp.clarityRating
          ? `${session.warmUp.clarityRating} / 5 (${CLARITY_LABELS[session.warmUp.clarityRating]})`
          : '—'
      }`
    );
    if (session.warmUp.practiceStats) {
      const ps = session.warmUp.practiceStats;
      lines.push(
        `- **Local draft structure check:** ${ps.wordCount} words · ${ps.paceLabel} · ${ps.fillerTotal} filler phrase${
          ps.fillerTotal === 1 ? '' : 's'
        }${ps.starCount === undefined ? '' : ` · ${ps.starCount}/4 STAR cues`}`
      );
      if (ps.rubricTotal) {
        lines.push(`- **Self-review rubric:** ${ps.rubricChecked ?? 0}/${ps.rubricTotal} checked`);
      }
    }
    lines.push(``);
  }

  if (!isWarmUpOnly) {
    lines.push(`## Session Notes`);
    lines.push(``);
    for (const note of notes) {
      lines.push(`- ${note}`);
    }
    lines.push(``);
  }

  lines.push(`---`);
  lines.push(
    `_Generated locally by MomentHush v1.0. MomentHush is a personal preparation and self-awareness tool — not a medical device, diagnosis, or emotional/confidence assessment._`
  );

  return lines.join('\n');
}

export function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
