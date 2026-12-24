import { describe, expect, it } from 'vitest';
import { DEFAULT_ROUTINES } from '@/services/storage/session-storage';
import { getErrorCodeLabel } from '@/utils/constants';

describe('V2 routines & diagnostics helpers', () => {
  it('provides sensible default preparation routines', () => {
    expect(DEFAULT_ROUTINES.length).toBeGreaterThanOrEqual(2);
    expect(DEFAULT_ROUTINES[0].name).toBeTruthy();
    expect(DEFAULT_ROUTINES[0].exerciseDurationSeconds).toBeGreaterThanOrEqual(30);
  });

  it('maps SmartSpectra error codes cleanly for live diagnostics', () => {
    expect(getErrorCodeLabel(1)).toBe('kInvalidState');
    expect(getErrorCodeLabel(2)).toBe('kAuthenticationFailed');
    expect(getErrorCodeLabel(4)).toBe('kCreditExhausted');
    expect(getErrorCodeLabel(11)).toBe('kTimestampGap');
    expect(getErrorCodeLabel(14)).toBe('kSustainedLowFrameRate');
  });
});
