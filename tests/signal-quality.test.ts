import { describe, expect, it } from 'vitest';
import {
  evaluateMetricQuality,
  evaluateOverallSignalQuality,
  isUsableMeasurement,
} from '@/services/smartspectra/signal-quality';
import { PROCESSING_STATUS, VALIDATION_CODES } from '@/utils/constants';

describe('signal-quality', () => {
  it('returns INITIALIZING while inside measurement window without a sample', () => {
    expect(
      evaluateMetricQuality(undefined, {
        isRunning: true,
        elapsedSeconds: 5,
        minWindowSeconds: 12,
        validationCode: VALIDATION_CODES.kOk,
      })
    ).toBe('INITIALIZING');
  });

  it('returns WAITING_FOR_SIGNAL after window elapses without a sample', () => {
    expect(
      evaluateMetricQuality(undefined, {
        isRunning: true,
        elapsedSeconds: 15,
        minWindowSeconds: 12,
        validationCode: VALIDATION_CODES.kOk,
      })
    ).toBe('WAITING_FOR_SIGNAL');
  });

  it('returns LOW_QUALITY on blocking validation hints even if metric exists', () => {
    expect(
      evaluateMetricQuality(
        { value: 72, confidence: 80, stable: true, timestamp: 100 },
        {
          isRunning: true,
          elapsedSeconds: 20,
          minWindowSeconds: 12,
          validationCode: VALIDATION_CODES.kTooDark,
        }
      )
    ).toBe('LOW_QUALITY');
  });

  it('returns AVAILABLE only when running, valid, and stable', () => {
    expect(
      evaluateMetricQuality(
        { value: 72, confidence: 75, stable: true, timestamp: 100 },
        {
          isRunning: true,
          elapsedSeconds: 20,
          minWindowSeconds: 12,
          validationCode: VALIDATION_CODES.kOk,
        }
      )
    ).toBe('AVAILABLE');
  });

  it('never marks unstable or zero readings as usable', () => {
    expect(
      isUsableMeasurement({ value: 72, confidence: 20, stable: false, timestamp: 100 })
    ).toBe(false);
    expect(
      isUsableMeasurement({ value: 0, confidence: 90, stable: true, timestamp: 100 })
    ).toBe(false);
    expect(
      isUsableMeasurement({ value: 72, confidence: 65, stable: true, timestamp: 100 })
    ).toBe(true);
  });

  it('evaluates overall quality across SDK states', () => {
    expect(
      evaluateOverallSignalQuality({
        processingStatus: PROCESSING_STATUS.kIdle,
        validationCode: VALIDATION_CODES.kOk,
      })
    ).toBe('STOPPED');

    expect(
      evaluateOverallSignalQuality({
        processingStatus: PROCESSING_STATUS.kError,
        validationCode: VALIDATION_CODES.kOk,
      })
    ).toBe('UNAVAILABLE');
  });
});
