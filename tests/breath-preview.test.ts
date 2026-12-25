import { liveReading } from '@/features/breathing/Garden';
import { PROCESSING_STATUS, VALIDATION_CODES } from '@/utils/constants';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { smartSpectraClient } from '@/services/smartspectra/sdk';
import { BREATH_PREVIEW_SECONDS, useSessionStore } from '@/store/session-store';

const stream = {} as MediaStream;
const state = useSessionStore.getState;

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('window', {
    readyroom: { setCameraConsent: vi.fn(async (granted: boolean) => ({ granted })) },
  });
  useSessionStore.setState({
    sdkConfig: { apiKey: 'test', hasApiKey: true, enableTelemetry: false, sdkVersion: '3.5.0' },
    overlay: 'none',
  });
  vi.spyOn(smartSpectraClient, 'start').mockImplementation(async (_config, callbacks) => {
    callbacks.onStreamAvailable(stream);
  });
  vi.spyOn(smartSpectraClient, 'stop').mockImplementation(() => {});
});

afterEach(async () => {
  await state().cancelSession();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('waits for consent and starts the preview clock when a stream opens', async () => {
  state().startBreathPreview();
  await vi.advanceTimersByTimeAsync(BREATH_PREVIEW_SECONDS * 1000);
  expect(state().sessionState).toBe('CONSENT_PENDING');
  expect(smartSpectraClient.start).not.toHaveBeenCalled();
  expect(state().previewEndsAt).toBeNull();

  await state().grantConsentAndStartCamera();
  expect(smartSpectraClient.start).toHaveBeenCalledWith(
    expect.objectContaining({ cameraProfile: 'low-load' }), expect.anything()
  );
  expect(state().previewEndsAt).toBe(Date.now() + BREATH_PREVIEW_SECONDS * 1000);
  await vi.advanceTimersByTimeAsync(BREATH_PREVIEW_SECONDS * 1000);
  expect(state()).toMatchObject({ breathPreview: 'expired', cameraActive: false, cameraStream: null });
  expect(smartSpectraClient.stop).toHaveBeenCalledOnce();
  expect(state().savedSessions).toHaveLength(0);

  await state().startResetFromPreview();
  expect(state()).toMatchObject({
    sessionState: 'CONSENT_PENDING',
    breathPreview: 'off',
    currentSession: { scenario: 'INTERVIEW', consentAccepted: false },
  });
  expect(smartSpectraClient.start).toHaveBeenCalledOnce();
});

it('continues into a new baseline on the running stream and clears the preview deadline', async () => {
  state().startBreathPreview();
  await state().grantConsentAndStartCamera();
  await state().startResetFromPreview();
  await vi.advanceTimersByTimeAsync(BREATH_PREVIEW_SECONDS * 1000);
  expect(state()).toMatchObject({
    sessionState: 'BASELINE_MEASUREMENT',
    breathPreview: 'off',
    previewEndsAt: null,
    cameraActive: true,
  });
  expect(state().cameraStream).toBe(stream);
  expect(smartSpectraClient.start).toHaveBeenCalledOnce();
  expect(smartSpectraClient.stop).not.toHaveBeenCalled();
});

it('keeps the same deadline after a camera mode change and stops on Back', async () => {
  state().startBreathPreview();
  await state().grantConsentAndStartCamera();
  const end = state().previewEndsAt;
  await vi.advanceTimersByTimeAsync(5000);
  await state().switchCameraProfile('standard');
  expect(state().previewEndsAt).toBe(end);
  await state().goBack();
  await vi.advanceTimersByTimeAsync(BREATH_PREVIEW_SECONDS * 1000);
  expect(state()).toMatchObject({
    sessionState: 'IDLE', breathPreview: 'off', cameraActive: false, previewEndsAt: null, currentSession: null,
  });
  expect(smartSpectraClient.stop).toHaveBeenCalledTimes(2);
});

it('offers camera-free practice and timer-only preparation without opening the camera', async () => {
  state().startBreathPreview();
  await state().practiceWithoutCamera();
  expect(state()).toMatchObject({ sessionState: 'IDLE', overlay: 'coach', currentSession: null });

  state().startBreathPreview();
  await state().continueWithoutCamera();
  expect(state()).toMatchObject({
    sessionState: 'USER_SELF_ASSESSMENT',
    breathPreview: 'off',
    currentSession: { mode: 'TIMER_ONLY', consentAccepted: false },
  });
  expect(smartSpectraClient.start).not.toHaveBeenCalled();
});

it('requires fresh consent when a camera mode switch is interrupted by starting a reset', async () => {
  state().startBreathPreview();
  await state().grantConsentAndStartCamera();
  let releasePermissions!: () => void;
  vi.mocked(window.readyroom!.setCameraConsent).mockImplementationOnce(() =>
    new Promise<{ granted: boolean }>((resolve) => {
      releasePermissions = () => resolve({ granted: false });
    })
  );

  const switching = state().switchCameraProfile('standard');
  await state().startResetFromPreview();
  releasePermissions();
  await switching;

  expect(state()).toMatchObject({
    sessionState: 'CONSENT_PENDING', cameraActive: false, currentSession: { consentAccepted: false },
  });
  expect(smartSpectraClient.start).toHaveBeenCalledOnce();
});

it('expires during scenario selection and retains the selected context through renewed consent', async () => {
  state().startBreathPreview();
  await state().grantConsentAndStartCamera();
  useSessionStore.setState({ planningPreview: true });
  state().selectScenario('PRESENTATION');
  useSessionStore.setState({ context: { track: 'Hackathon pitch', detail: 'Judges', goal: '', topic: 'Prototype' } });
  await vi.advanceTimersByTimeAsync(BREATH_PREVIEW_SECONDS * 1000);
  expect(state()).toMatchObject({ breathPreview: 'expired', cameraStream: null, planningPreview: true });
  await state().startResetFromPreview();
  expect(state()).toMatchObject({
    sessionState: 'CONSENT_PENDING',
    planningPreview: false,
    currentSession: { scenario: 'PRESENTATION', consentAccepted: false },
    context: { track: 'Hackathon pitch', topic: 'Prototype' },
  });
  expect(smartSpectraClient.start).toHaveBeenCalledOnce();
});

it('captures post-measurement before an optional final breath and releases the camera on continuation', async () => {
  state().startBreathPreview();
  await state().grantConsentAndStartCamera();
  await state().startResetFromPreview();
  useSessionStore.setState({ sessionState: 'POST_MEASUREMENT' });
  await state().completePostMeasurement(35, true);
  expect(state()).toMatchObject({ finalBreath: true, cameraActive: true, currentSession: { postExercise: { durationSeconds: 35 } } });
  await state().finishPostMeasurement();
  expect(state()).toMatchObject({ finalBreath: false, cameraActive: false, sessionState: 'POST_SELF_ASSESSMENT' });
});

it('keeps rapid trace packets flowing through baseline, preparation and the breathing exercise', async () => {
  state().startNewFlow();
  state().proceedToConsent();
  await state().grantConsentAndStartCamera();
  const callbacks = vi.mocked(smartSpectraClient.start).mock.calls[0][1];
  callbacks.onProcessingStatus(PROCESSING_STATUS.kRunning);
  callbacks.onValidationStatus(VALIDATION_CODES.kOk, 0, '');
  state().beginBaselineMeasurement();

  function sendSamples(offset: number) {
    for (let i = 1; i <= 8; i += 1) {
      callbacks.onMetrics({
        chestSamples: [{ timestampUs: offset + i * 30_000, stable: true, value: i }],
        abdomenSamples: [],
      }, offset + i * 30_000);
    }
  }

  sendSamples(0);
  expect(liveReading(state().live, Date.now())?.channel).toBe('chest');
  state().completeBaselineMeasurement(60);
  state().proceedToSelfAssessment();
  expect(state().sessionState).toBe('USER_SELF_ASSESSMENT');
  expect(state().cameraStream).toBe(stream);
  expect(liveReading(state().live, Date.now())?.channel).toBe('chest');

  callbacks.onValidationStatus(VALIDATION_CODES.kNoFaceFound, 300_000, '');
  expect(liveReading(state().live, Date.now())).toBeUndefined();
  callbacks.onValidationStatus(VALIDATION_CODES.kOk, 400_000, '');
  sendSamples(500_000);
  state().startBreathingExercise();
  expect(state().sessionState).toBe('BREATHING_EXERCISE');
  expect(liveReading(state().live, Date.now())?.channel).toBe('chest');

  state().finishBreathingExercise(60);
  expect(state().sessionState).toBe('POST_MEASUREMENT');
  expect(liveReading(state().live, Date.now())?.channel).toBe('chest');
  await state().completePostMeasurement(60);
  expect(state()).toMatchObject({ sessionState: 'POST_SELF_ASSESSMENT', cameraActive: false });
  expect(liveReading(state().live, Date.now())).toBeUndefined();
});
