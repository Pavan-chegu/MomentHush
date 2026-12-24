import type { SessionState } from '@/types/session';

/**
 * Explicit allowed state transitions per MomentHush PRD §9.5.
 * Prevents users from jumping directly to a completed summary before
 * required measurement / exercise steps have completed.
 */
const ALLOWED_TRANSITIONS: Record<SessionState, SessionState[]> = {
  IDLE: ['SCENARIO_SELECTED'],
  SCENARIO_SELECTED: ['IDLE', 'CONSENT_PENDING'],
  CONSENT_PENDING: ['SCENARIO_SELECTED', 'CAMERA_INITIALIZING', 'USER_SELF_ASSESSMENT', 'IDLE'],
  CAMERA_INITIALIZING: ['CONSENT_PENDING', 'BASELINE_MEASUREMENT', 'USER_SELF_ASSESSMENT', 'IDLE'],
  BASELINE_MEASUREMENT: ['CAMERA_INITIALIZING', 'BASELINE_READY', 'IDLE'],
  BASELINE_READY: ['USER_SELF_ASSESSMENT', 'BASELINE_MEASUREMENT', 'IDLE'],
  USER_SELF_ASSESSMENT: ['BASELINE_READY', 'CONSENT_PENDING', 'BREATHING_EXERCISE', 'IDLE'],
  BREATHING_EXERCISE: ['USER_SELF_ASSESSMENT', 'POST_MEASUREMENT', 'POST_SELF_ASSESSMENT', 'IDLE'],
  POST_MEASUREMENT: ['POST_SELF_ASSESSMENT', 'SESSION_SUMMARY', 'IDLE'],
  POST_SELF_ASSESSMENT: ['SESSION_SUMMARY', 'IDLE'],
  SESSION_SUMMARY: ['COMPLETED', 'IDLE', 'SCENARIO_SELECTED'],
  COMPLETED: ['IDLE', 'SCENARIO_SELECTED'],
};

export function canTransition(from: SessionState, to: SessionState): boolean {
  if (from === to) return true;
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

export function assertTransition(from: SessionState, to: SessionState): SessionState {
  if (!canTransition(from, to)) {
    throw new Error(`Invalid session transition: ${from} → ${to}`);
  }
  return to;
}

export function createSessionId(): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `rr-${Date.now()}-${random}`;
}

export function getFlowStepIndex(state: SessionState): number {
  switch (state) {
    case 'SCENARIO_SELECTED':
      return 1;
    case 'CONSENT_PENDING':
    case 'CAMERA_INITIALIZING':
      return 2;
    case 'BASELINE_MEASUREMENT':
    case 'BASELINE_READY':
      return 3;
    case 'USER_SELF_ASSESSMENT':
    case 'BREATHING_EXERCISE':
      return 4;
    case 'POST_MEASUREMENT':
    case 'POST_SELF_ASSESSMENT':
      return 5;
    case 'SESSION_SUMMARY':
    case 'COMPLETED':
      return 6;
    case 'IDLE':
    default:
      return 0;
  }
}

export const FLOW_STEPS = [
  'Moment',
  'Consent & Camera',
  'Baseline',
  'Prepare',
  'Re-measure',
  'Summary',
] as const;
