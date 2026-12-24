import { create } from 'zustand';
import type {
  HRVValue,
  LiveMetricsState,
  MeasurementSnapshot,
  MeasurementValue,
} from '@/types/metrics';
import { MEASUREMENT_WINDOWS_SECONDS } from '@/types/metrics';
import type {
  AppSettings,
  BreathingExerciseType,
  CustomRoutine,
  PreparationScenario,
  PreparationSession,
  SessionState,
  WarmUpRecord,
} from '@/types/session';
import type { MomentHushSdkConfig } from '@/types/electron';
import {
  appendWaveformSamples,
  computeMedianHrv,
  computeMedianMeasurement,
} from '@/services/smartspectra/metrics';
import { smartSpectraClient } from '@/services/smartspectra/sdk';
import type { CameraProfile } from '@/services/camera/capture';
import { collectPhaseSample, evaluateOverallSignalQuality, isCaptureClear } from '@/services/smartspectra/signal-quality';
import { canTransition, createSessionId } from '@/services/session/session-manager';
import {
  clearAllSavedSessions,
  deleteSavedSession,
  listSavedSessions,
  loadRoutines,
  loadSettings,
  saveRoutines,
  saveSessionLocally,
  saveSettings,
} from '@/services/storage/session-storage';
import {
  getErrorCodeLabel,
  getExerciseDefinition,
  getFriendlyValidationMessage,
  getProcessingLabel,
  PROCESSING_STATUS,
  VALIDATION_CODES,
} from '@/utils/constants';

export type ActiveOverlay = 'none' | 'history' | 'privacy' | 'warmup';

const initialLiveMetrics = (): LiveMetricsState => ({
  processingStatus: PROCESSING_STATUS.kUninitialized,
  processingLabel: getProcessingLabel(PROCESSING_STATUS.kUninitialized),
  validationCode: VALIDATION_CODES.kCameraTuning,
  validationHint: 'Camera has not started yet.',
  overallQuality: 'STOPPED',
  chestStable: false,
  abdomenStable: false,
  waveform: [],
  sampleCount: 0,
});

interface SessionStore {
  // App-level state
  overlay: ActiveOverlay;
  isElectronBridgeAvailable: boolean;
  sdkConfig: MomentHushSdkConfig;
  sdkConfigLoaded: boolean;
  settings: AppSettings;
  routines: CustomRoutine[];
  savedSessions: PreparationSession[];
  historyLoaded: boolean;

  // Active session state
  sessionState: SessionState;
  currentSession: PreparationSession | null;
  cameraStream: MediaStream | null;
  cameraActive: boolean;
  cameraError: string | null;
  cameraBusy: boolean;
  cameraProfile: CameraProfile;
  measurementStartMs: number;
  live: LiveMetricsState;
  sessionSavedFlag: boolean;

  // Rolling buffers strictly in-memory for computing reliable snapshots
  phasePulseSamples: MeasurementValue[];
  phaseBreathingSamples: MeasurementValue[];
  phaseHrvSamples: HRVValue[];

  // Actions
  initializeApp: () => Promise<void>;
  setOverlay: (overlay: ActiveOverlay) => void;
  updateSettings: (partial: Partial<AppSettings>) => void;

  startNewFlow: () => void;
  startRoutine: (routine: CustomRoutine) => void;
  addRoutine: (routine: Omit<CustomRoutine, 'id' | 'createdAt'>) => void;
  removeRoutine: (id: string) => void;
  selectScenario: (scenario: PreparationScenario) => void;
  proceedToConsent: () => void;
  grantConsentAndStartCamera: (profile?: CameraProfile) => Promise<void>;
  switchCameraProfile: (profile: CameraProfile) => Promise<void>;
  continueWithoutCamera: () => Promise<void>;
  stopCamera: () => Promise<void>;
  beginBaselineMeasurement: () => void;
  completeBaselineMeasurement: (elapsedSeconds: number) => void;
  proceedToSelfAssessment: () => void;
  setSelfAssessmentBefore: (rating: number) => void;
  selectExercise: (exercise: BreathingExerciseType, durationSeconds: number) => void;
  startBreathingExercise: () => void;
  finishBreathingExercise: (actualDurationSeconds: number) => void;
  completePostMeasurement: (elapsedSeconds: number) => Promise<void>;
  setSelfAssessmentAfter: (rating: number) => void;
  finishSummaryAndComplete: () => void;
  saveCurrentSession: () => Promise<void>;
  saveWarmUpRecord: (record: WarmUpRecord, scenario: PreparationScenario) => Promise<void>;
  cancelSession: () => Promise<void>;
  goBack: () => Promise<void>;

  // History
  refreshHistory: () => Promise<void>;
  removeSession: (id: string) => Promise<void>;
  clearAllHistory: () => Promise<void>;
}

let lastWaveformFlushMs = 0;
let firstMetricsLogged = false;
let cameraRequest = 0;

export const useSessionStore = create<SessionStore>((set, get) => ({
  overlay: 'none',
  isElectronBridgeAvailable: false,
  sdkConfig: {
    hasApiKey: false,
    apiKey: '',
    enableTelemetry: false,
    sdkVersion: '3.5.0',
  },
  sdkConfigLoaded: false,
  settings: loadSettings(),
  routines: loadRoutines(),
  savedSessions: [],
  historyLoaded: false,

  sessionState: 'IDLE',
  currentSession: null,
  cameraStream: null,
  cameraActive: false,
  cameraError: null,
  cameraBusy: false,
  cameraProfile: 'low-load',
  measurementStartMs: 0,
  live: initialLiveMetrics(),
  sessionSavedFlag: false,

  phasePulseSamples: [],
  phaseBreathingSamples: [],
  phaseHrvSamples: [],

  initializeApp: async () => {
    const hasBridge = Boolean(window.readyroom);
    if (!hasBridge) {
      set({
        isElectronBridgeAvailable: false,
        sdkConfigLoaded: true,
      });
      await get().refreshHistory();
      return;
    }

    try {
      const config = await window.readyroom!.getSdkConfig();
      set({
        isElectronBridgeAvailable: true,
        sdkConfig: config,
        sdkConfigLoaded: true,
      });
    } catch (err) {
      console.error('[MomentHush] Failed to load SDK config from Electron bridge:', err);
      set({
        isElectronBridgeAvailable: true,
        sdkConfigLoaded: true,
      });
    }
    await get().refreshHistory();
  },

  setOverlay: (overlay) => set({ overlay }),

  updateSettings: (partial) => {
    const next = { ...get().settings, ...partial };
    saveSettings(next);
    set({ settings: next });
  },

  startNewFlow: () => {
    const session: PreparationSession = {
      id: createSessionId(),
      scenario: 'INTERVIEW',
      mode: 'BIOMETRIC',
      startedAt: new Date().toISOString(),
      consentAccepted: false,
      exerciseType: 'GUIDED_SLOW',
      exerciseDurationSeconds: getExerciseDefinition('GUIDED_SLOW').defaultDurationSeconds,
      status: 'IN_PROGRESS',
    };
    set({
      overlay: 'none',
      sessionState: 'SCENARIO_SELECTED',
      currentSession: session,
      cameraError: null,
      sessionSavedFlag: false,
      phasePulseSamples: [],
      phaseBreathingSamples: [],
      phaseHrvSamples: [],
      live: initialLiveMetrics(),
    });
  },

  startRoutine: (routine) => {
    const nextSettings: AppSettings = {
      ...get().settings,
      baselineDurationSeconds: routine.baselineDurationSeconds,
      postDurationSeconds: routine.baselineDurationSeconds,
      inhaleSeconds: routine.inhaleSeconds,
      exhaleSeconds: routine.exhaleSeconds,
    };
    saveSettings(nextSettings);

    const session: PreparationSession = {
      id: createSessionId(),
      scenario: routine.scenario,
      mode: 'BIOMETRIC',
      startedAt: new Date().toISOString(),
      consentAccepted: false,
      exerciseType: routine.exerciseType,
      exerciseDurationSeconds: routine.exerciseDurationSeconds,
      status: 'IN_PROGRESS',
    };

    set({
      overlay: 'none',
      settings: nextSettings,
      sessionState: 'CONSENT_PENDING',
      currentSession: session,
      cameraError: null,
      sessionSavedFlag: false,
      phasePulseSamples: [],
      phaseBreathingSamples: [],
      phaseHrvSamples: [],
      live: initialLiveMetrics(),
    });
  },

  addRoutine: (routineData) => {
    const created: CustomRoutine = {
      ...routineData,
      id: `rt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
    };
    const next = [created, ...get().routines].slice(0, 12);
    saveRoutines(next);
    set({ routines: next });
  },

  removeRoutine: (id) => {
    const next = get().routines.filter((r) => r.id !== id);
    saveRoutines(next);
    set({ routines: next });
  },

  selectScenario: (scenario) => {
    const current = get().currentSession;
    if (!current) {
      get().startNewFlow();
    }
    set((state) => ({
      currentSession: state.currentSession
        ? { ...state.currentSession, scenario }
        : null,
    }));
  },

  proceedToConsent: () => {
    if (!canTransition(get().sessionState, 'CONSENT_PENDING')) return;
    set({ sessionState: 'CONSENT_PENDING', cameraError: null });
  },

  grantConsentAndStartCamera: async (profile = 'low-load') => {
    const { sdkConfig, currentSession, sessionState, cameraActive, cameraBusy } = get();
    const reopening = sessionState === 'CAMERA_INITIALIZING' && currentSession?.consentAccepted &&
      !cameraActive && !cameraBusy;
    if (!currentSession || (sessionState !== 'CONSENT_PENDING' && !reopening)) return;
    const request = ++cameraRequest;

    // Persist explicit consent choice in current session
    const updatedSession: PreparationSession = {
      ...currentSession,
      consentAccepted: true,
      mode: 'BIOMETRIC',
    };

    set({
      currentSession: updatedSession,
      sessionState: 'CAMERA_INITIALIZING',
      cameraBusy: true,
      cameraProfile: profile,
      cameraError: null,
      live: {
        ...initialLiveMetrics(),
        processingStatus: PROCESSING_STATUS.kStarting,
        processingLabel: getProcessingLabel(PROCESSING_STATUS.kStarting),
        overallQuality: 'INITIALIZING',
        validationHint: 'Requesting camera permission and initializing SmartSpectra SDK…',
      },
    });

    try {
      if (window.readyroom) {
        await window.readyroom.setCameraConsent(true);
      }
      if (request !== cameraRequest) return;

      if (!sdkConfig.hasApiKey || !sdkConfig.apiKey) {
        throw new Error(
          'SMARTSPECTRA_API_KEY is not configured yet. Add your Presage SmartSpectra API key to the .env file in the project root, then restart MomentHush — or continue in breathing timer-only mode.'
        );
      }

      lastWaveformFlushMs = 0;
      firstMetricsLogged = false;

      await smartSpectraClient.start(
        {
          apiKey: sdkConfig.apiKey,
          enableTelemetry: sdkConfig.enableTelemetry,
          cameraProfile: profile,
        },
        {
          onStreamAvailable: (stream) => {
            set({ cameraStream: stream, cameraActive: true, cameraError: null });
          },
          onProcessingStatus: (status) => {
            console.log(`[MomentHush SDK] processingStatus=${status} (${getProcessingLabel(status)})`);
            set((state) => {
              const overallQuality = evaluateOverallSignalQuality({
                processingStatus: status,
                validationCode: state.live.validationCode,
                pulse: state.live.pulse,
                breathingRate: state.live.breathingRate,
                hasError: Boolean(state.live.lastError),
              });
              return {
                live: {
                  ...state.live,
                  processingStatus: status,
                  processingLabel: getProcessingLabel(status),
                  overallQuality,
                },
              };
            });
          },
          onValidationStatus: (code, _ts, hint) => {
            set((state) => {
              const friendlyHint = getFriendlyValidationMessage(code, hint);
              const overallQuality = evaluateOverallSignalQuality({
                processingStatus: state.live.processingStatus,
                validationCode: code,
                pulse: state.live.pulse,
                breathingRate: state.live.breathingRate,
                hasError: Boolean(state.live.lastError),
              });
              return {
                live: {
                  ...state.live,
                  validationCode: code,
                  validationHint: friendlyHint,
                  overallQuality,
                  ...(code === VALIDATION_CODES.kOk ? {} : {
                    waveform: [],
                    chestStable: false,
                    abdomenStable: false,
                    lastTraceAt: undefined,
                  }),
                },
              };
            });
          },
          onMetrics: (update) => {
            if (!firstMetricsLogged) {
              firstMetricsLogged = true;
              console.log(
                `[MomentHush SDK] first metrics received (pulse=${update.pulse?.value ?? 'none'}, breathing=${update.breathingRate?.value ?? 'none'}, hrv=${update.hrv?.rmssd ?? 'none'}, chestSamples=${update.chestSamples.length}, abdomenSamples=${update.abdomenSamples.length})`
              );
            }
            const now = Date.now();
            set((state) => {
              if (!state.cameraActive || state.live.lastError) return state;

              const captureClear = isCaptureClear(state.live.processingStatus, state.live.validationCode);
              const isCollectingPhase = captureClear &&
                (state.sessionState === 'BASELINE_MEASUREMENT' || state.sessionState === 'POST_MEASUREMENT');
              const phaseStart = isCollectingPhase ? state.measurementStartMs : undefined;

              // Throttle waveform UI updates (~10 Hz) so renderer stays smooth (PRD §8.1)
              let nextWaveform = state.live.waveform;
              let lastTraceAt = state.live.lastTraceAt;
              if (
                captureClear &&
                (update.chestSamples.length > 0 || update.abdomenSamples.length > 0) &&
                now - lastWaveformFlushMs >= 90
              ) {
                lastWaveformFlushMs = now;
                nextWaveform = appendWaveformSamples(
                  state.live.waveform,
                  update.chestSamples,
                  update.abdomenSamples
                );
                if ((nextWaveform.at(-1)?.timestampUs ?? -Infinity) >
                    (state.live.waveform.at(-1)?.timestampUs ?? -Infinity)) {
                  lastTraceAt = now;
                }
              }

              const nextPulse = update.pulse ?? state.live.pulse;
              const nextBreathingRate = update.breathingRate ?? state.live.breathingRate;
              const nextHrv = update.hrv ?? state.live.hrv;
              const chestStable =
                update.chestSamples.length > 0
                  ? update.chestSamples[update.chestSamples.length - 1].stable
                  : state.live.chestStable;
              const abdomenStable =
                update.abdomenSamples.length > 0
                  ? update.abdomenSamples[update.abdomenSamples.length - 1].stable
                  : state.live.abdomenStable;

              const overallQuality = evaluateOverallSignalQuality({
                processingStatus: state.live.processingStatus,
                validationCode: state.live.validationCode,
                pulse: nextPulse,
                breathingRate: nextBreathingRate,
                hasError: false,
              });

              return {
                phasePulseSamples: collectPhaseSample(state.phasePulseSamples, update.pulse, phaseStart, MEASUREMENT_WINDOWS_SECONDS.pulseRate),
                phaseBreathingSamples: collectPhaseSample(state.phaseBreathingSamples, update.breathingRate, phaseStart, MEASUREMENT_WINDOWS_SECONDS.breathingRate),
                phaseHrvSamples: collectPhaseSample(state.phaseHrvSamples, update.hrv, phaseStart, MEASUREMENT_WINDOWS_SECONDS.hrv),
                live: {
                  ...state.live,
                  pulse: nextPulse,
                  breathingRate: nextBreathingRate,
                  hrv: nextHrv,
                  chestStable,
                  abdomenStable,
                  waveform: nextWaveform,
                  lastTraceAt,
                  overallQuality,
                  lastError: undefined,
                  sampleCount: state.live.sampleCount + 1,
                  lastUpdatedAt: now,
                },
              };
            });
          },
          onError: (code, message, retryable) => {
            const label = getErrorCodeLabel(code);
            const fullMessage = `${label}: ${message}`;
            console.error(`[MomentHush SDK] error code=${code} (${label}) retryable=${retryable} message=${message}`);

            // Stop frame forwarding immediately so a terminal SDK state does not flood dropped-frame warnings
            void get().stopCamera();

            set((state) => ({
              cameraActive: false,
              cameraStream: null,
              cameraError: fullMessage,
              live: {
                ...state.live,
                lastError: { code, message: fullMessage, retryable },
                overallQuality: 'UNAVAILABLE',
                processingStatus: PROCESSING_STATUS.kError,
                processingLabel: 'Error',
              },
            }));
          },
        }
      );

      if (request === cameraRequest) set({ cameraBusy: false });
    } catch (err) {
      if (request !== cameraRequest) return;
      void get().stopCamera();
      const message =
        err instanceof Error
          ? err.message
          : 'Unable to initialize camera or SmartSpectra SDK.';
      set((state) => ({
        cameraBusy: false,
        cameraActive: false,
        cameraError: message,
        live: {
          ...state.live,
          processingStatus: PROCESSING_STATUS.kError,
          processingLabel: 'Error',
          overallQuality: 'UNAVAILABLE',
        },
      }));
    }
  },

  switchCameraProfile: async (profile) => {
    const { sessionState, cameraBusy, currentSession } = get();
    if (sessionState !== 'CAMERA_INITIALIZING' || cameraBusy || !currentSession?.consentAccepted) return;
    await get().stopCamera();
    if (get().currentSession?.id !== currentSession.id) return;
    await get().grantConsentAndStartCamera(profile);
  },

  continueWithoutCamera: async () => {
    await get().stopCamera();
    const current = get().currentSession;
    if (!current) return;
    set({
      currentSession: {
        ...current,
        mode: 'TIMER_ONLY',
        consentAccepted: false,
      },
      cameraError: null,
      sessionState: 'USER_SELF_ASSESSMENT',
    });
  },

  stopCamera: async () => {
    cameraRequest += 1;
    smartSpectraClient.stop();
    set((state) => ({
      cameraStream: null,
      cameraActive: false,
      cameraBusy: false,
      live: {
        ...state.live,
        processingStatus: PROCESSING_STATUS.kIdle,
        processingLabel: getProcessingLabel(PROCESSING_STATUS.kIdle),
        overallQuality: 'STOPPED',
        waveform: [],
        chestStable: false,
        abdomenStable: false,
        lastTraceAt: undefined,
      },
    }));
    if (window.readyroom) {
      try {
        await window.readyroom.setCameraConsent(false);
      } catch {
        // ignore
      }
    }
  },

  beginBaselineMeasurement: () => {
    if (!canTransition(get().sessionState, 'BASELINE_MEASUREMENT')) return;
    set({
      sessionState: 'BASELINE_MEASUREMENT',
      measurementStartMs: Date.now(),
      phasePulseSamples: [],
      phaseBreathingSamples: [],
      phaseHrvSamples: [],
    });
  },

  completeBaselineMeasurement: (elapsedSeconds) => {
    const { phasePulseSamples, phaseBreathingSamples, phaseHrvSamples, currentSession, live } =
      get();
    if (!currentSession) return;

    const pulseRate = computeMedianMeasurement(phasePulseSamples);
    const breathingRate = computeMedianMeasurement(phaseBreathingSamples);
    const hrv = computeMedianHrv(phaseHrvSamples);

    const snapshot: MeasurementSnapshot = {
      capturedAt: new Date().toISOString(),
      durationSeconds: Math.round(elapsedSeconds),
      pulseRate,
      breathingRate,
      hrv,
      signalStatus:
        pulseRate || breathingRate ? 'AVAILABLE' : live.overallQuality === 'LOW_QUALITY' ? 'LOW_QUALITY' : 'UNAVAILABLE',
    };

    set({
      currentSession: {
        ...currentSession,
        baseline: snapshot,
      },
      sessionState: 'BASELINE_READY',
    });
  },

  proceedToSelfAssessment: () => {
    if (!canTransition(get().sessionState, 'USER_SELF_ASSESSMENT')) return;
    set({ sessionState: 'USER_SELF_ASSESSMENT' });
  },

  setSelfAssessmentBefore: (rating) => {
    set((state) => ({
      currentSession: state.currentSession
        ? { ...state.currentSession, selfAssessmentBefore: rating }
        : null,
    }));
  },

  selectExercise: (exerciseType, durationSeconds) => {
    set((state) => ({
      currentSession: state.currentSession
        ? {
            ...state.currentSession,
            exerciseType,
            exerciseDurationSeconds: durationSeconds,
          }
        : null,
    }));
  },

  startBreathingExercise: () => {
    if (!canTransition(get().sessionState, 'BREATHING_EXERCISE')) return;
    set({
      sessionState: 'BREATHING_EXERCISE',
      measurementStartMs: Date.now(),
    });
  },

  finishBreathingExercise: (actualDurationSeconds) => {
    const current = get().currentSession;
    if (!current) return;

    const nextState: SessionState =
      current.mode === 'BIOMETRIC' && get().cameraActive
        ? 'POST_MEASUREMENT'
        : 'POST_SELF_ASSESSMENT';

    set({
      currentSession: {
        ...current,
        exerciseDurationSeconds: Math.max(1, Math.round(actualDurationSeconds)),
      },
      sessionState: nextState,
      measurementStartMs: Date.now(),
      phasePulseSamples: [],
      phaseBreathingSamples: [],
      phaseHrvSamples: [],
    });
  },

  completePostMeasurement: async (elapsedSeconds) => {
    const { phasePulseSamples, phaseBreathingSamples, phaseHrvSamples, currentSession, live } =
      get();
    if (!currentSession) return;

    const pulseRate = computeMedianMeasurement(phasePulseSamples);
    const breathingRate = computeMedianMeasurement(phaseBreathingSamples);
    const hrv = computeMedianHrv(phaseHrvSamples);

    const snapshot: MeasurementSnapshot = {
      capturedAt: new Date().toISOString(),
      durationSeconds: Math.round(elapsedSeconds),
      pulseRate,
      breathingRate,
      hrv,
      signalStatus:
        pulseRate || breathingRate ? 'AVAILABLE' : live.overallQuality === 'LOW_QUALITY' ? 'LOW_QUALITY' : 'UNAVAILABLE',
    };

    // Always turn off camera promptly after post-measurement finishes (PRD §8.1, §8.2)
    await get().stopCamera();

    if (get().currentSession?.id !== currentSession.id || get().sessionState !== 'POST_MEASUREMENT') return;
    set({
      currentSession: {
        ...currentSession,
        postExercise: snapshot,
      },
      sessionState: 'POST_SELF_ASSESSMENT',
    });
  },

  setSelfAssessmentAfter: (rating) => {
    set((state) => ({
      currentSession: state.currentSession
        ? { ...state.currentSession, selfAssessmentAfter: rating }
        : null,
    }));
  },

  finishSummaryAndComplete: () => {
    const current = get().currentSession;
    if (!current) {
      set({ sessionState: 'IDLE' });
      return;
    }

    const completed: PreparationSession = {
      ...current,
      completedAt: new Date().toISOString(),
      status: 'COMPLETED',
    };

    set({
      currentSession: completed,
      sessionState: 'SESSION_SUMMARY',
    });

    if (get().settings.autoSaveSessions) {
      void get().saveCurrentSession();
    }
  },

  saveCurrentSession: async () => {
    const current = get().currentSession;
    if (!current || get().sessionSavedFlag) return;
    try {
      await saveSessionLocally(current);
      set({ sessionSavedFlag: true });
      await get().refreshHistory();
    } catch (err) {
      console.warn('[MomentHush] Could not save session locally:', err);
    }
  },

  saveWarmUpRecord: async (record, scenario) => {
    const current = get().currentSession;
    if (current) {
      const updated: PreparationSession = {
        ...current,
        warmUp: record,
      };
      set({ currentSession: updated, overlay: 'none' });

      // Update saved local copy if the session was already saved or auto-save is enabled
      if (get().sessionSavedFlag || get().settings.autoSaveSessions) {
        try {
          await saveSessionLocally(updated);
          set({ sessionSavedFlag: true });
          await get().refreshHistory();
        } catch (err) {
          console.warn('[MomentHush] Could not persist updated warm-up:', err);
        }
      }
      return;
    }

    // Standalone quick warm-up saved directly to local history
    const standalone: PreparationSession = {
      id: createSessionId(),
      scenario,
      mode: 'WARMUP_ONLY',
      startedAt: record.completedAt,
      completedAt: record.completedAt,
      consentAccepted: false,
      warmUp: record,
      status: 'COMPLETED',
    };

    try {
      await saveSessionLocally(standalone);
      await get().refreshHistory();
      set({ overlay: 'history' });
    } catch (err) {
      console.warn('[MomentHush] Could not save standalone warm-up:', err);
      set({ overlay: 'none' });
    }
  },

  cancelSession: async () => {
    await get().stopCamera();
    set({
      sessionState: 'IDLE',
      currentSession: null,
      cameraError: null,
      sessionSavedFlag: false,
      phasePulseSamples: [],
      phaseBreathingSamples: [],
      phaseHrvSamples: [],
      live: initialLiveMetrics(),
    });
  },

  goBack: async () => {
    const state = get().sessionState;
    switch (state) {
      case 'SCENARIO_SELECTED':
        set({ sessionState: 'IDLE', currentSession: null });
        break;
      case 'CONSENT_PENDING':
        set({ sessionState: 'SCENARIO_SELECTED' });
        break;
      case 'CAMERA_INITIALIZING':
        await get().stopCamera();
        set({ sessionState: 'CONSENT_PENDING', cameraError: null });
        break;
      case 'BASELINE_READY':
        set({ sessionState: 'CAMERA_INITIALIZING' });
        break;
      case 'USER_SELF_ASSESSMENT':
        if (get().currentSession?.mode === 'TIMER_ONLY') {
          set({ sessionState: 'CONSENT_PENDING' });
        } else {
          set({ sessionState: 'BASELINE_READY' });
        }
        break;
      default:
        break;
    }
  },

  refreshHistory: async () => {
    try {
      const sessions = await listSavedSessions();
      set({ savedSessions: sessions, historyLoaded: true });
    } catch {
      set({ historyLoaded: true });
    }
  },

  removeSession: async (id) => {
    await deleteSavedSession(id);
    await get().refreshHistory();
  },

  clearAllHistory: async () => {
    await clearAllSavedSessions();
    set({ savedSessions: [], sessionSavedFlag: false });
  },
}));
