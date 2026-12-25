import { plans } from '@/services/practice';
import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Timer,
} from 'lucide-react';
import { CameraPreview } from '@/components/CameraPreview';
import { DiagnosticsDrawer } from '@/components/DiagnosticsDrawer';
import { SessionBreathMirror } from '@/features/breathing/BreathMirror';
import { CAMERA_PROFILES, type CameraProfile } from '@/services/camera/capture';
import { BREATH_PREVIEW_SECONDS, useSessionStore } from '@/store/session-store';
import { VALIDATION_CODES } from '@/utils/constants';

const SETUP_TIPS = [
  'Sit comfortably with your camera on a steady surface',
  'Face the camera directly and keep your face centered',
  'Ensure even, front-facing lighting (avoid strong backlighting)',
  'Keep your upper chest visible for breathing measurements',
  'Avoid talking during baseline and post-exercise captures',
];

export const CameraSetupScreen: React.FC = () => {
  const cameraStream = useSessionStore((s) => s.cameraStream);
  const cameraActive = useSessionStore((s) => s.cameraActive);
  const cameraBusy = useSessionStore((s) => s.cameraBusy);
  const cameraProfile = useSessionStore((s) => s.cameraProfile);
  const cameraError = useSessionStore((s) => s.cameraError);
  const breathPreview = useSessionStore((s) => s.breathPreview);
  const previewEndsAt = useSessionStore((s) => s.previewEndsAt);
  const isPreview = breathPreview !== 'off';
  const previewExpired = breathPreview === 'expired';
  const [now, setNow] = useState(Date.now);
  const live = useSessionStore((s) => s.live);
  const plan = useSessionStore(s => s.plan);
  const settings = useSessionStore((s) => s.settings);
  const reducedMotion = settings.reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const stopCamera = useSessionStore((s) => s.stopCamera);
  const grantConsentAndStartCamera = useSessionStore((s) => s.grantConsentAndStartCamera);
  const switchCameraProfile = useSessionStore((s) => s.switchCameraProfile);
  const beginBaselineMeasurement = useSessionStore((s) => s.beginBaselineMeasurement);
  const practiceWithoutCamera = useSessionStore((s) => s.practiceWithoutCamera);
  const continueWithoutCamera = useSessionStore((s) => s.continueWithoutCamera);
  const goBack = useSessionStore((s) => s.goBack);

  useEffect(() => {
    if (previewEndsAt === null || previewExpired) return;
    setNow(Date.now());
    const ticker = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(ticker);
  }, [previewEndsAt, previewExpired]);

  const previewSeconds = previewEndsAt === null ? null
    : Math.min(BREATH_PREVIEW_SECONDS, Math.max(0, Math.ceil((previewEndsAt - now) / 1000)));

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h2 tabIndex={-1} className="text-2xl font-semibold tracking-tight text-white">
          {previewExpired ? 'Breath Mirror preview complete' : isPreview ? 'Try Breath Mirror' : 'Camera environment check'}
        </h2>
        {isPreview ? (
          <p className="mt-1 text-sm text-slate-300">
            {previewExpired ? 'Camera off. You can start a reset or practise a question.'
              : 'Keep your face and upper chest in view. Tuckfern follows breathing motion when tracking starts.'}
            {!previewExpired && previewSeconds !== null && (
              <span className="ml-2 tabular-nums">{previewSeconds}s left</span>
            )}
          </p>
        ) : (
          <p className="mt-1 text-sm text-slate-400">
            Frame your face and upper chest. You can preview Breath Mirror here or start your{' '}
            {plan === 'Custom' ? settings.baselineDurationSeconds : plans[plan].capture}-second baseline.
          </p>
        )}
      </div>

      {cameraError && (
        <div
          role="alert"
          className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-rose-500/40 bg-rose-950/40 p-4 text-sm text-rose-100"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-300" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold">Camera or SmartSpectra SDK issue</p>
              <p className="text-xs leading-relaxed text-rose-100/85">{cameraError}</p>
              {live.lastError?.code === 14 && (
                <p className="text-xs leading-relaxed text-rose-100/85">
                  Use Low load and brighter front lighting. Close other apps using the webcam before retrying.
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {live.lastError?.code === 14 && cameraProfile === 'standard' && (
              <button
                type="button"
                disabled={cameraBusy}
                onClick={() => void switchCameraProfile('low-load')}
                className="rounded-lg border border-rose-400/50 bg-rose-900/50 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-800/70 disabled:opacity-50"
              >
                Retry in Low load
              </button>
            )}
            <button
              type="button"
              onClick={() => void grantConsentAndStartCamera(cameraProfile)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/50 bg-rose-900/50 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-800/70"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Retry
            </button>
            <button
              type="button"
              onClick={() => void continueWithoutCamera()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-slate-700"
            >
              <Timer className="h-3.5 w-3.5" aria-hidden="true" />
              Use timer only
            </button>
          </div>
        </div>
      )}

      <div className={previewExpired ? 'hidden' : 'grid items-stretch gap-5 md:grid-cols-2'}>
        <div>
          <CameraPreview
            stream={cameraStream}
            quality={live.overallQuality}
            hint={live.validationHint}
            onStopCamera={() => void stopCamera()}
            showCameraTools
            cameraCheck={{
              profile: cameraProfile,
              sdkReportsLowFps: live.validationCode === VALIDATION_CODES.kFrameRateTooLow,
            }}
            reducedMotion={reducedMotion}
          />
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-300">
            <span id="profile-label">Camera mode</span>
            <div role="group" aria-labelledby="profile-label" className="inline-flex flex-wrap gap-2">
              {(Object.keys(CAMERA_PROFILES) as CameraProfile[]).map((profile) => (
                <button key={profile} type="button" aria-pressed={profile === cameraProfile}
                  disabled={cameraBusy} onClick={() => void switchCameraProfile(profile)}
                  className="rounded-lg border border-slate-700 px-3 py-1.5 text-slate-100 aria-pressed:border-accent-moss aria-pressed:bg-accent-moss/15 disabled:opacity-50">
                  {CAMERA_PROFILES[profile].label}
                </button>
              ))}
            </div>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Auto-framing adjusts this preview. Keep your face and upper chest centered for sensing.
          </p>
        </div>
        <SessionBreathMirror />
      </div>

      <details hidden={previewExpired} className="glass-card rounded-2xl p-4">
        <summary className="cursor-pointer text-sm font-semibold text-white">Camera setup tips</summary>
        <div className="mt-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-white">SDK status</h3>
              <p className="mt-1 flex items-center gap-2 text-xs text-slate-300">
                {cameraBusy && (
                  <Loader2 className={`h-3.5 w-3.5 text-accent-pear-soft ${reducedMotion ? '' : 'motion-safe:animate-spin'}`} />
                )}
                <span>{live.processingLabel}</span>
              </p>
            </div>

            <div className="h-px bg-slate-800" />

            <div>
              <h3 className="text-sm font-semibold text-white">For a clear reading</h3>
              <ul className="mt-3 space-y-2.5">
                {SETUP_TIPS.map((tip) => (
                  <li key={tip} className="flex items-start gap-2 text-xs text-slate-300">
                    <CheckCircle2
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-moss-soft"
                      aria-hidden="true"
                    />
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <p className="mt-5 text-[11px] leading-relaxed text-slate-400">
            Pulse typically appears after ~12s, breathing after ~30s, and HRV after ~60s of
            steady capture.
          </p>
        </div>
      </details>

      {!previewExpired && <DiagnosticsDrawer />}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={() => void goBack()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/70 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800/60 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {isPreview ? 'Back to welcome' : 'Back'}
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          {!previewExpired && !cameraActive && !cameraBusy && !cameraError && (
            <button type="button" onClick={() => void grantConsentAndStartCamera(cameraProfile)}
              className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-200">
              Restart camera
            </button>
          )}
          {isPreview && (
            <button type="button" onClick={() => void practiceWithoutCamera()}
              className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-200">
              Practice without a camera
            </button>
          )}
          <button
            type="button"
            onClick={() => void continueWithoutCamera()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/60 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-slate-800/70"
          >
            <Timer className="h-4 w-4 text-accent-moss-soft" aria-hidden="true" />
            Switch to timer only
          </button>

          <button
            type="button"
            disabled={cameraBusy || (!isPreview && !cameraActive)}
            onClick={isPreview ? () => useSessionStore.setState({ planningPreview: true }) : beginBaselineMeasurement}
            className="inline-flex items-center gap-2 rounded-xl bg-accent-pear px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-pear-soft hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-45"
          >
            {isPreview ? 'Start a full reset' : 'Start baseline measurement'}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};
