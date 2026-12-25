import { Companion } from '@/components/Companion';
import React, { useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  Database,
  EyeOff,
  Radio,
  Shield,
  Timer,
} from 'lucide-react';
import { useSessionStore } from '@/store/session-store';
import { getScenarioDefinition } from '@/utils/constants';

export const ConsentScreen: React.FC = () => {
  const currentSession = useSessionStore((s) => s.currentSession);
  const isPreview = useSessionStore((s) => s.breathPreview !== 'off');
  const sdkConfig = useSessionStore((s) => s.sdkConfig);
  const isElectronBridgeAvailable = useSessionStore((s) => s.isElectronBridgeAvailable);
  const grantConsentAndStartCamera = useSessionStore((s) => s.grantConsentAndStartCamera);
  const continueWithoutCamera = useSessionStore((s) => s.continueWithoutCamera);
  const practiceWithoutCamera = useSessionStore((s) => s.practiceWithoutCamera);
  const goBack = useSessionStore((s) => s.goBack);

  const [acknowledged, setAcknowledged] = useState(false);

  const scenario = getScenarioDefinition(currentSession?.scenario ?? 'INTERVIEW');

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <span className="text-xs font-medium uppercase tracking-wider text-accent-moss-soft">
          {isPreview ? 'Breath Mirror preview' : scenario.label} · Explicit Consent
        </span>
        <h2 tabIndex={-1} className="mt-1 text-2xl font-semibold tracking-tight text-white">
          Camera consent &amp; data handling
        </h2>
        <p className="mt-1.5 text-sm text-slate-300">
          {isPreview ? 'Try up to 60 seconds with Tuckfern. The camera stops when the preview ends unless you start a full reset.' : scenario.introMessage}
        </p>
      </div>

      <Companion>You decide whether to use the camera.</Companion>
      <div className="glass-card space-y-4 rounded-2xl p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Camera className="h-4 w-4 text-accent-pear-soft" aria-hidden="true" />
              Why the camera is needed
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              Your webcam observes subtle visual cues to estimate pulse rate, breathing
              rate, breathing waveform, and optional HRV (when a full 60s window is
              captured). Facial expressions are excluded.
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <EyeOff className="h-4 w-4 text-accent-moss-soft" aria-hidden="true" />
              No recording or storage of video
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              MomentHush never records, stores, or uploads camera footage or raw image
              frames. Continuous breathing waveforms are kept in memory only for live
              feedback during your session. Auto-framing detects face position on this device
              to center the preview and can be switched off.
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Radio className="h-4 w-4 text-accent-pear-soft" aria-hidden="true" />
              SmartSpectra SDK network &amp; telemetry
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              Diagnostic telemetry is explicitly set to{' '}
              <code className="rounded bg-slate-800 px-1 py-0.5 text-slate-200">
                enableTelemetry = {String(sdkConfig.enableTelemetry)}
              </code>
              . Disabling diagnostic telemetry does not disable all SDK network traffic:
              SmartSpectra still makes authenticated requests to Presage services for SDK
              operation.
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Database className="h-4 w-4 text-accent-moss-soft" aria-hidden="true" />
              Local data &amp; full control
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              No cloud backend, account, or third-party AI is used. You can stop the
              camera at any time, choose whether to save session summaries locally, and
              delete saved sessions from History or Privacy settings.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-slate-700/70 bg-slate-950/50 px-3.5 py-2.5 text-xs text-slate-300">
          <Shield className="mt-0.5 h-4 w-4 shrink-0 text-accent-moss-soft" aria-hidden="true" />
          <span>
            MomentHush is for personal preparation and physiological self-awareness only.
            It does not diagnose medical conditions, anxiety, or stress, and does not
            score confidence.
          </span>
        </div>
      </div>

      {/* Explicit consent checkbox */}
      <label className="glass-card flex cursor-pointer items-start gap-3 rounded-2xl p-4 transition hover:border-slate-500/70">
        <span className="relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
          <input
            type="checkbox"
            checked={acknowledged}
            onChange={(e) => setAcknowledged(e.target.checked)}
            className="peer sr-only"
          />
          <span
            className={`flex h-5 w-5 items-center justify-center rounded-md border transition ${
              acknowledged
                ? 'border-accent-pear bg-accent-pear text-white'
                : 'border-slate-600 bg-slate-900'
            }`}
          >
            {acknowledged && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
          </span>
        </span>
        <span className="text-xs leading-relaxed text-slate-200">
          I understand how MomentHush uses my camera and the Presage SmartSpectra SDK, and
          I give explicit consent to activate my camera for {isPreview
            ? 'this preview and the full reset if I choose to start one'
            : 'this preparation session'}.
        </span>
      </label>

      {!isElectronBridgeAvailable && (
        <div className="rounded-xl border border-amber-500/35 bg-amber-950/35 px-4 py-3 text-xs text-amber-100">
          <strong>Browser preview detected:</strong> Open the{' '}
          <strong>MomentHush Electron desktop window</strong> (run{' '}
          <code className="rounded bg-black/30 px-1 py-0.5">npm run dev</code> in your
          terminal) for live SmartSpectra camera sensing, or use the breathing timer below.
        </div>
      )}

      {isElectronBridgeAvailable && !sdkConfig.hasApiKey && (
        <div className="rounded-xl border border-amber-500/35 bg-amber-950/35 px-4 py-3 text-xs text-amber-100">
          <strong>Note:</strong> <code className="rounded bg-black/30 px-1 py-0.5">SMARTSPECTRA_API_KEY</code> is
          currently empty in <code className="rounded bg-black/30 px-1 py-0.5">.env</code>. You can add it and
          restart for live SmartSpectra measurements, or continue without the camera below.
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={() => void goBack()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/70 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800/60 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          {isPreview && (
            <button type="button" onClick={() => void practiceWithoutCamera()}
              className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-200">
              Practice without a camera
            </button>
          )}
          <button
            type="button"
            onClick={() => void continueWithoutCamera()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/60 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:border-slate-500 hover:bg-slate-800/70"
          >
            <Timer className="h-4 w-4 text-accent-moss-soft" aria-hidden="true" />
            Use breathing timer only
          </button>

          <button
            type="button"
            disabled={!acknowledged || (isPreview && (!isElectronBridgeAvailable || !sdkConfig.hasApiKey))}
            onClick={() => void grantConsentAndStartCamera()}
            className="inline-flex items-center gap-2 rounded-xl bg-accent-pear px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-pear-soft hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Camera className="h-4 w-4" aria-hidden="true" />
            {isPreview ? 'Allow camera and try preview' : 'Allow camera and continue'}
          </button>
        </div>
      </div>
    </div>
  );
};
