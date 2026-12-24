import type { HRVValue, MeasurementValue, SignalQuality } from '@/types/metrics';
import { PROCESSING_STATUS, VALIDATION_CODES } from '@/utils/constants';

export interface QualityDescriptor {
  state: SignalQuality;
  label: string;
  guidance: string;
  tone: 'neutral' | 'good' | 'warn' | 'error';
}

export function isCaptureClear(processingStatus: number, validationCode: number): boolean {
  return processingStatus === PROCESSING_STATUS.kRunning && validationCode === VALIDATION_CODES.kOk;
}

export function collectPhaseSample<T extends MeasurementValue | HRVValue>(
  samples: T[],
  sample: T | undefined,
  phaseStartedAtMs: number | undefined,
  windowSeconds: number
): T[] {
  if (!sample || !isUsableMeasurement(sample) || phaseStartedAtMs === undefined) return samples;
  if (sample.timestamp < (phaseStartedAtMs + windowSeconds * 1000) * 1000) return samples;
  if (sample.timestamp <= (samples.at(-1)?.timestamp ?? -Infinity)) return samples;
  return [...samples, sample];
}

const BLOCKING_VALIDATION_CODES = new Set<number>([
  VALIDATION_CODES.kNoFaceFound,
  VALIDATION_CODES.kMultipleFacesFound,
  VALIDATION_CODES.kTooDark,
  VALIDATION_CODES.kTooBright,
  VALIDATION_CODES.kExcessiveMotion,
  VALIDATION_CODES.kFrameRateTooLow,
  VALIDATION_CODES.kFaceTooClose,
  VALIDATION_CODES.kFaceTooFar,
  VALIDATION_CODES.kFaceNotCentered,
  VALIDATION_CODES.kFaceNotForward,
  VALIDATION_CODES.kFaceTooHigh,
  VALIDATION_CODES.kFaceTooLow,
  VALIDATION_CODES.kFaceSizeOutOfRange,
  VALIDATION_CODES.kChestNotVisible,
]);

/**
 * Evaluates a single metric's logical signal state without inventing values
 * or representing SDK confidence as a medical accuracy percentage.
 */
export function evaluateMetricQuality(
  metric: MeasurementValue | HRVValue | undefined,
  options: {
    isRunning: boolean;
    elapsedSeconds: number;
    minWindowSeconds: number;
    validationCode: number;
    hasError?: boolean;
  }
): SignalQuality {
  if (options.hasError) return 'UNAVAILABLE';
  if (!options.isRunning) return 'STOPPED';

  if (BLOCKING_VALIDATION_CODES.has(options.validationCode)) {
    return 'LOW_QUALITY';
  }

  if (!metric) {
    return options.elapsedSeconds < options.minWindowSeconds
      ? 'INITIALIZING'
      : 'WAITING_FOR_SIGNAL';
  }

  if (!metric.stable) {
    return 'LOW_QUALITY';
  }

  return 'AVAILABLE';
}

/**
 * Centralized overall session signal-quality resolver per PRD §7.3.
 */
export function evaluateOverallSignalQuality(params: {
  processingStatus: number;
  validationCode: number;
  pulse?: MeasurementValue;
  breathingRate?: MeasurementValue;
  hasError?: boolean;
}): SignalQuality {
  if (params.hasError || params.processingStatus === PROCESSING_STATUS.kError) {
    return 'UNAVAILABLE';
  }

  if (
    params.processingStatus === PROCESSING_STATUS.kUninitialized ||
    params.processingStatus === PROCESSING_STATUS.kIdle ||
    params.processingStatus === PROCESSING_STATUS.kStopping
  ) {
    return 'STOPPED';
  }

  if (
    params.processingStatus === PROCESSING_STATUS.kStarting ||
    params.validationCode === VALIDATION_CODES.kCameraTuning
  ) {
    return 'INITIALIZING';
  }

  if (BLOCKING_VALIDATION_CODES.has(params.validationCode)) {
    return 'LOW_QUALITY';
  }

  if (params.pulse?.stable || params.breathingRate?.stable) {
    return 'AVAILABLE';
  }

  return 'WAITING_FOR_SIGNAL';
}

export function describeSignalQuality(state: SignalQuality): QualityDescriptor {
  switch (state) {
    case 'INITIALIZING':
      return {
        state,
        label: 'Initializing',
        guidance: 'Warming up measurement window. Sit comfortably and hold still.',
        tone: 'neutral',
      };
    case 'WAITING_FOR_SIGNAL':
      return {
        state,
        label: 'Waiting for signal',
        guidance: 'Collecting enough stable frames before showing a reading.',
        tone: 'neutral',
      };
    case 'AVAILABLE':
      return {
        state,
        label: 'Good signal',
        guidance: 'Live measurements are stabilizing.',
        tone: 'good',
      };
    case 'LOW_QUALITY':
      return {
        state,
        label: 'Low signal quality',
        guidance: 'Follow the camera positioning or lighting hint to improve signal quality.',
        tone: 'warn',
      };
    case 'UNAVAILABLE':
      return {
        state,
        label: 'Unavailable',
        guidance: 'This measurement could not be reliably obtained right now.',
        tone: 'error',
      };
    case 'STOPPED':
    default:
      return {
        state: 'STOPPED',
        label: 'Stopped',
        guidance: 'Camera measurement is inactive.',
        tone: 'neutral',
      };
  }
}

export function isUsableMeasurement(
  metric: MeasurementValue | HRVValue | undefined
): boolean {
  if (!metric) return false;
  if (!metric.stable) return false;
  if ('value' in metric) {
    return Number.isFinite(metric.value) && metric.value > 0;
  }
  return Number.isFinite(metric.rmssd) && metric.rmssd > 0;
}
