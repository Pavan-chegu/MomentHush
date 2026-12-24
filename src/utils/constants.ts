import type { ExerciseDefinition, ScenarioDefinition } from '@/types/session';

export const SCENARIOS: ScenarioDefinition[] = [
  {
    id: 'INTERVIEW',
    label: 'Job interview',
    shortLabel: 'Interview',
    description: 'Take a few minutes to settle in before an upcoming interview.',
    introMessage:
      "Let's take a few minutes to settle into your preparation routine before your interview.",
    closingNote: 'Carry this steady preparation into your conversation.',
  },
  {
    id: 'PRESENTATION',
    label: 'Presentation',
    shortLabel: 'Presentation',
    description: 'Prepare yourself before speaking in front of an audience.',
    introMessage:
      "Let's take a moment to prepare before you step in front of your audience.",
    closingNote: 'Take a calm breath as you begin your presentation.',
  },
  {
    id: 'IMPORTANT_MEETING',
    label: 'Important meeting',
    shortLabel: 'Meeting',
    description: 'Pause and center yourself before a high-stakes discussion.',
    introMessage:
      "Let's take a quiet pause to prepare before your important meeting.",
    closingNote: 'You have taken time to prepare yourself for this discussion.',
  },
  {
    id: 'DIFFICULT_CONVERSATION',
    label: 'Difficult conversation',
    shortLabel: 'Conversation',
    description: 'Give yourself space before a challenging conversation.',
    introMessage:
      "Let's take a few steady minutes before your conversation begins.",
    closingNote: 'Move into your conversation at your own pace.',
  },
  {
    id: 'EXAM',
    label: 'Examination / viva',
    shortLabel: 'Exam / viva',
    description: 'Settle in before an exam, oral defense, or project demo.',
    introMessage:
      "Let's take a few quiet minutes to prepare yourself before your examination.",
    closingNote: 'Begin your exam with steady focus and clear pacing.',
  },
  {
    id: 'OTHER',
    label: 'Other moment',
    shortLabel: 'Custom',
    description: 'A customizable preparation session for any moment that matters.',
    introMessage:
      "Let's take a few minutes to prepare yourself for your upcoming moment.",
    closingNote: "Take what you've practiced into your next moment.",
  },
];

export const EXERCISES: ExerciseDefinition[] = [
  {
    id: 'GENTLE_BREATHING',
    label: 'Gentle breathing',
    description:
      'Follow a comfortable, even rhythm with no breath holding. Stop anytime.',
    inhaleSeconds: 4,
    exhaleSeconds: 4,
    defaultDurationSeconds: 90,
    hasCadence: true,
  },
  {
    id: 'GUIDED_SLOW',
    label: 'Guided slow breathing',
    description:
      'A gentle extended exhale cadence you can adjust or leave whenever you like.',
    inhaleSeconds: 4,
    exhaleSeconds: 6,
    defaultDurationSeconds: 120,
    hasCadence: true,
  },
  {
    id: 'NATURAL_BREATHING',
    label: 'Natural breathing',
    description:
      'No enforced pace. Breathe naturally and observe your live breathing waveform.',
    inhaleSeconds: 4,
    exhaleSeconds: 4,
    defaultDurationSeconds: 90,
    hasCadence: false,
  },
];

/**
 * Matches SmartSpectra SDK ValidationCode enum values (v3.5.0).
 */
export const VALIDATION_CODES = {
  kOk: 0,
  kNoFaceFound: 1,
  kMultipleFacesFound: 2,
  kFaceNotCentered: 3,
  kFaceSizeOutOfRange: 4,
  kTooDark: 5,
  kTooBright: 6,
  kChestNotVisible: 7,
  kCameraTuning: 10,
  kFrameRateTooLow: 11,
  kExcessiveMotion: 12,
  kFaceTooClose: 13,
  kFaceTooFar: 14,
  kFaceTooHigh: 15,
  kFaceTooLow: 16,
  kFaceNotForward: 17,
} as const;

export const PROCESSING_STATUS = {
  kUninitialized: 0,
  kIdle: 1,
  kStarting: 2,
  kRunning: 3,
  kStopping: 4,
  kError: 5,
} as const;

export function getProcessingLabel(status: number): string {
  switch (status) {
    case PROCESSING_STATUS.kUninitialized:
      return 'Not started';
    case PROCESSING_STATUS.kIdle:
      return 'Ready';
    case PROCESSING_STATUS.kStarting:
      return 'Starting camera…';
    case PROCESSING_STATUS.kRunning:
      return 'Measuring live';
    case PROCESSING_STATUS.kStopping:
      return 'Stopping…';
    case PROCESSING_STATUS.kError:
      return 'Error';
    default:
      return 'Unknown';
  }
}

export function getErrorCodeLabel(code: number): string {
  switch (code) {
    case 0:
      return 'kOk';
    case 1:
      return 'kInvalidState';
    case 2:
      return 'kAuthenticationFailed';
    case 3:
      return 'kConfigurationFailed';
    case 4:
      return 'kCreditExhausted';
    case 5:
      return 'kNetworkError';
    case 6:
      return 'kServerError';
    case 7:
      return 'kInputUnavailable';
    case 8:
      return 'kProcessingFailed';
    case 9:
      return 'kFrameConversionFailed';
    case 10:
      return 'kNonMonotonicTimestamp';
    case 11:
      return 'kTimestampGap';
    case 13:
      return 'kMetricNotAuthorized';
    case 14:
      return 'kSustainedLowFrameRate';
    default:
      return `error_${code}`;
  }
}

export function getFriendlyValidationMessage(code: number, sdkHint?: string): string {
  switch (code) {
    case VALIDATION_CODES.kOk:
      return 'Signal conditions look good. Keep still and breathe naturally.';
    case VALIDATION_CODES.kNoFaceFound:
      return 'Position your face in the center of the frame.';
    case VALIDATION_CODES.kMultipleFacesFound:
      return 'Multiple faces detected. Keep only yourself in the frame.';
    case VALIDATION_CODES.kFaceNotCentered:
      return 'Center your face gently inside the camera view.';
    case VALIDATION_CODES.kFaceSizeOutOfRange:
      return 'Adjust your distance slightly so your head and upper chest fit comfortably.';
    case VALIDATION_CODES.kTooDark:
      return 'Lighting is dim. Move toward even, front-facing light.';
    case VALIDATION_CODES.kTooBright:
      return 'Image looks too bright or backlit. Reduce glare behind or in front of you.';
    case VALIDATION_CODES.kChestNotVisible:
      return 'Keep your upper chest visible for breathing measurements.';
    case VALIDATION_CODES.kCameraTuning:
      return 'Camera is adjusting exposure and focus. Hold still for a moment.';
    case VALIDATION_CODES.kFrameRateTooLow:
      return 'Frame rate is low. Close heavy apps or ensure bright lighting.';
    case VALIDATION_CODES.kExcessiveMotion:
      return 'Movement detected. Rest comfortably and try to stay still.';
    case VALIDATION_CODES.kFaceTooClose:
      return 'Move back slightly so your face and upper chest are visible.';
    case VALIDATION_CODES.kFaceTooFar:
      return 'Move slightly closer to the camera.';
    case VALIDATION_CODES.kFaceTooHigh:
      return 'Lower the camera angle slightly or sit a little lower.';
    case VALIDATION_CODES.kFaceTooLow:
      return 'Raise the camera angle slightly or sit upright.';
    case VALIDATION_CODES.kFaceNotForward:
      return 'Face the camera directly during measurement.';
    default:
      return sdkHint?.trim() || 'Checking camera conditions…';
  }
}

export function getScenarioDefinition(id: ScenarioDefinition['id']): ScenarioDefinition {
  return SCENARIOS.find((s) => s.id === id) ?? SCENARIOS[0];
}

export function getExerciseDefinition(id: ExerciseDefinition['id']): ExerciseDefinition {
  return EXERCISES.find((e) => e.id === id) ?? EXERCISES[0];
}

export const READINESS_LABELS: Record<number, string> = {
  1: 'Not ready yet',
  2: 'Somewhat unsettled',
  3: 'Neutral / steady',
  4: 'Mostly ready',
  5: 'Ready to begin',
};
