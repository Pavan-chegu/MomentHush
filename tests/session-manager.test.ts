import { describe, expect, it } from 'vitest';
import { assertTransition, canTransition } from '@/services/session/session-manager';

describe('session state machine', () => {
  it('prevents skipping straight to SESSION_SUMMARY from early states', () => {
    expect(canTransition('IDLE', 'SESSION_SUMMARY')).toBe(false);
    expect(canTransition('SCENARIO_SELECTED', 'SESSION_SUMMARY')).toBe(false);
    expect(canTransition('CONSENT_PENDING', 'SESSION_SUMMARY')).toBe(false);
    expect(canTransition('BASELINE_MEASUREMENT', 'SESSION_SUMMARY')).toBe(false);
    expect(() => assertTransition('IDLE', 'SESSION_SUMMARY')).toThrow();
  });

  it('allows the intended preparation flow transitions', () => {
    expect(canTransition('IDLE', 'SCENARIO_SELECTED')).toBe(true);
    expect(canTransition('SCENARIO_SELECTED', 'CONSENT_PENDING')).toBe(true);
    expect(canTransition('CONSENT_PENDING', 'CAMERA_INITIALIZING')).toBe(true);
    expect(canTransition('CAMERA_INITIALIZING', 'BASELINE_MEASUREMENT')).toBe(true);
    expect(canTransition('BASELINE_MEASUREMENT', 'BASELINE_READY')).toBe(true);
    expect(canTransition('BASELINE_READY', 'USER_SELF_ASSESSMENT')).toBe(true);
    expect(canTransition('USER_SELF_ASSESSMENT', 'BREATHING_EXERCISE')).toBe(true);
    expect(canTransition('BREATHING_EXERCISE', 'POST_MEASUREMENT')).toBe(true);
    expect(canTransition('POST_MEASUREMENT', 'POST_SELF_ASSESSMENT')).toBe(true);
    expect(canTransition('POST_SELF_ASSESSMENT', 'SESSION_SUMMARY')).toBe(true);
  });

  it('allows cancellation to IDLE from every active step', () => {
    const activeStates = [
      'SCENARIO_SELECTED',
      'CONSENT_PENDING',
      'CAMERA_INITIALIZING',
      'BASELINE_MEASUREMENT',
      'BASELINE_READY',
      'USER_SELF_ASSESSMENT',
      'BREATHING_EXERCISE',
      'POST_MEASUREMENT',
      'POST_SELF_ASSESSMENT',
    ] as const;

    for (const s of activeStates) {
      expect(canTransition(s, 'IDLE')).toBe(true);
    }
  });
});
