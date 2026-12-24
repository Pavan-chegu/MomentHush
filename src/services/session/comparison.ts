import type { MeasurementSnapshot } from '@/types/metrics';
import type { MetricComparison } from '@/types/session';
import { isUsableMeasurement } from '@/services/smartspectra/signal-quality';

/**
 * Compares baseline and post-exercise measurements honestly and neutrally.
 *
 * Rules enforced (PRD §5.9, §7.4):
 * - Compare ONLY metrics with reliable/stable measurements in BOTH periods.
 * - Never invent or interpolate missing values.
 * - Never label a physiological change as "better", "calmer", or "more confident".
 */
export function buildMetricComparisons(
  baseline: MeasurementSnapshot | undefined,
  post: MeasurementSnapshot | undefined
): MetricComparison[] {
  const pulseBefore = isUsableMeasurement(baseline?.pulseRate)
    ? Math.round(baseline!.pulseRate!.value)
    : undefined;
  const pulseAfter = isUsableMeasurement(post?.pulseRate)
    ? Math.round(post!.pulseRate!.value)
    : undefined;

  const breathBefore = isUsableMeasurement(baseline?.breathingRate)
    ? Math.round(baseline!.breathingRate!.value * 10) / 10
    : undefined;
  const breathAfter = isUsableMeasurement(post?.breathingRate)
    ? Math.round(post!.breathingRate!.value * 10) / 10
    : undefined;

  const hrvBefore = isUsableMeasurement(baseline?.hrv) ? baseline!.hrv : undefined;
  const hrvAfter = isUsableMeasurement(post?.hrv) ? post!.hrv : undefined;

  const comparisons: MetricComparison[] = [
    makeComparison('pulseRate', 'Pulse rate', 'BPM', pulseBefore, pulseAfter, 0),
    makeComparison('breathingRate', 'Breathing rate', 'breaths/min', breathBefore, breathAfter, 1),
    makeComparison('hrvRmssd', 'HRV (RMSSD)', 'ms', hrvBefore?.rmssd, hrvAfter?.rmssd, 1),
    makeComparison('hrvSdnn', 'HRV (SDNN)', 'ms', hrvBefore?.sdnn, hrvAfter?.sdnn, 1),
  ];

  return comparisons;
}

function makeComparison(
  key: MetricComparison['key'],
  label: string,
  unit: string,
  before: number | undefined,
  after: number | undefined,
  decimals: number
): MetricComparison {
  const comparable = before !== undefined && after !== undefined;
  const delta = comparable
    ? Number((after - before).toFixed(decimals))
    : undefined;

  let note = 'Unavailable for comparison because a reliable reading was not captured in both periods.';
  if (comparable && delta !== undefined) {
    if (delta === 0) {
      note = `Measured ${label.toLowerCase()} stayed the same across both periods.`;
    } else {
      const sign = delta > 0 ? '+' : '';
      note = `Measured ${label.toLowerCase()} changed by ${sign}${delta} ${unit} between periods.`;
    }
  } else if (before !== undefined && after === undefined) {
    note = 'Captured at baseline only; post-exercise reading was not stable enough to compare.';
  } else if (before === undefined && after !== undefined) {
    note = 'Captured post-exercise only; baseline reading was not stable enough to compare.';
  }

  return {
    key,
    label,
    unit,
    before,
    after,
    comparable,
    delta,
    note,
  };
}

/**
 * Produces neutral, descriptive session notes strictly separating
 * physiological observations from subjective self-assessments.
 */
export function generateSessionNotes(params: {
  comparisons: MetricComparison[];
  selfBefore?: number;
  selfAfter?: number;
  isTimerOnly: boolean;
}): string[] {
  const notes: string[] = [];

  if (params.isTimerOnly) {
    notes.push(
      'This session ran in breathing timer mode without camera-based physiological measurements.'
    );
  } else {
    const pulse = params.comparisons.find((c) => c.key === 'pulseRate');
    const breathing = params.comparisons.find((c) => c.key === 'breathingRate');
    const hrv = params.comparisons.find((c) => c.key === 'hrvRmssd');

    if (pulse?.comparable && pulse.delta !== undefined) {
      if (pulse.delta === 0) {
        notes.push('Your measured pulse rate was unchanged between the two measurement periods.');
      } else {
        notes.push(
          `Your measured pulse rate changed from ${pulse.before} to ${pulse.after} BPM between the two measurement periods.`
        );
      }
    } else {
      notes.push(
        'Pulse rate could not be compared across both periods due to missing or low-stability readings.'
      );
    }

    if (breathing?.comparable && breathing.delta !== undefined) {
      if (breathing.delta === 0) {
        notes.push('Your measured breathing rate was unchanged between the two measurement periods.');
      } else {
        notes.push(
          `Your measured breathing rate changed from ${breathing.before} to ${breathing.after} breaths/min between the two measurement periods.`
        );
      }
    } else {
      notes.push(
        'Breathing rate could not be compared across both periods due to missing or low-stability readings.'
      );
    }

    if (hrv?.comparable && hrv.delta !== undefined) {
      notes.push(
        `Your measured HRV (RMSSD) changed from ${hrv.before} to ${hrv.after} ms across the two full measurement windows.`
      );
    }
  }

  if (params.selfBefore !== undefined && params.selfAfter !== undefined) {
    if (params.selfAfter > params.selfBefore) {
      notes.push(
        `In your own self-assessment, you reported feeling more prepared afterward (${params.selfBefore}/5 to ${params.selfAfter}/5).`
      );
    } else if (params.selfAfter < params.selfBefore) {
      notes.push(
        `In your own self-assessment, your reported readiness changed from ${params.selfBefore}/5 to ${params.selfAfter}/5.`
      );
    } else {
      notes.push(
        `In your own self-assessment, your reported readiness stayed at ${params.selfAfter}/5.`
      );
    }
  }

  return notes;
}

export function formatDelta(delta: number | undefined, unit: string): string {
  if (delta === undefined) return '—';
  if (delta === 0) return `0 ${unit}`;
  const sign = delta > 0 ? '+' : '';
  return `${sign}${delta} ${unit}`;
}
