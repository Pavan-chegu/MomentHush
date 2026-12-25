import type { MeasurementSnapshot } from './metrics';

export type PreparationScenario =
  | 'INTERVIEW'
  | 'PRESENTATION'
  | 'IMPORTANT_MEETING'
  | 'DIFFICULT_CONVERSATION'
  | 'EXAM'
  | 'OTHER';

export type SessionMode = 'BIOMETRIC' | 'TIMER_ONLY' | 'WARMUP_ONLY';

export type BreathingExerciseType =
  | 'GENTLE_BREATHING'
  | 'GUIDED_SLOW'
  | 'NATURAL_BREATHING';

export interface WarmUpPracticeStats {
  wordCount: number;
  paceLabel: string;
  fillerTotal: number;
  starCount?: number;
  rubricChecked?: number;
  rubricTotal?: number;
}

export interface WarmUpRecord {
  promptId: string;
  promptText: string;
  durationSeconds: number;
  clarityRating?: number;
  practiceStats?: WarmUpPracticeStats;
  completedAt: string;
}

/**
 * Explicit session state machine per MomentHush PRD §9.5
 */
export type SessionState =
  | 'IDLE'
  | 'SCENARIO_SELECTED'
  | 'CONSENT_PENDING'
  | 'CAMERA_INITIALIZING'
  | 'BASELINE_MEASUREMENT'
  | 'BASELINE_READY'
  | 'USER_SELF_ASSESSMENT'
  | 'BREATHING_EXERCISE'
  | 'POST_MEASUREMENT'
  | 'POST_SELF_ASSESSMENT'
  | 'SESSION_SUMMARY'
  | 'COMPLETED';

export type SessionStatus =
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'ERROR';

export interface PreparationSession {
  id: string;
  scenario: PreparationScenario;
  mode: SessionMode;
  startedAt: string;
  completedAt?: string;
  consentAccepted: boolean;
  baseline?: MeasurementSnapshot;
  postExercise?: MeasurementSnapshot;
  selfAssessmentBefore?: number;
  selfAssessmentAfter?: number;
  exerciseType?: BreathingExerciseType;
  exerciseDurationSeconds?: number;
  warmUp?: WarmUpRecord;
  status: SessionStatus;
}

export interface ScenarioDefinition {
  id: PreparationScenario;
  label: string;
  shortLabel: string;
  description: string;
  introMessage: string;
  closingNote: string;
}

export interface ExerciseDefinition {
  id: BreathingExerciseType;
  label: string;
  description: string;
  inhaleSeconds: number;
  exhaleSeconds: number;
  defaultDurationSeconds: number;
  hasCadence: boolean;
}

export interface MetricComparison {
  key: 'pulseRate' | 'breathingRate' | 'hrvRmssd' | 'hrvSdnn';
  label: string;
  unit: string;
  before?: number;
  after?: number;
  comparable: boolean;
  delta?: number;
  note: string;
}

export type AppTheme = 'dark' | 'light';

export interface CustomRoutine {
  id: string;
  name: string;
  scenario: PreparationScenario;
  baselineDurationSeconds: number;
  exerciseType: BreathingExerciseType;
  exerciseDurationSeconds: number;
  inhaleSeconds: number;
  exhaleSeconds: number;
  createdAt: string;
}

export interface AppSettings {
  baselineDurationSeconds: number;
  postDurationSeconds: number;
  reducedMotion: boolean;
  autoSaveSessions: boolean;
  audioCuesEnabled: boolean;
  theme: AppTheme;
  customScenarioLabel: string;
  inhaleSeconds: number;
  exhaleSeconds: number;
}
