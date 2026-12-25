import { SessionBreathMirror } from '@/features/breathing/BreathMirror';
import { ValuesToggle } from '@/components/Companion';
import React, { useEffect, useRef, useState } from 'react';
import { Activity, AlertCircle, HeartPulse, StopCircle, Wind } from 'lucide-react';
import { CameraPreview } from '@/components/CameraPreview';
import { CircularTimer } from '@/components/CircularTimer';
import { SignalCard } from '@/components/SignalCard';
import { evaluateMetricQuality } from '@/services/smartspectra/signal-quality';
import { useSessionStore } from '@/store/session-store';
import { MEASUREMENT_PACKET_GRACE_SECONDS, MEASUREMENT_WINDOWS_SECONDS } from '@/types/metrics';

export const PostMeasurementScreen: React.FC = () => {
  const cameraStream = useSessionStore((s) => s.cameraStream);
  const cameraError = useSessionStore((s) => s.cameraError);
  const live = useSessionStore((s) => s.live);
  const settings = useSessionStore((s) => s.settings);
  const currentSession = useSessionStore((s) => s.currentSession);
  const measurementStartMs = useSessionStore((s) => s.measurementStartMs);
  const completePostMeasurement = useSessionStore((s) => s.completePostMeasurement);
  const cancelSession = useSessionStore((s) => s.cancelSession);
  const stopCamera = useSessionStore((s) => s.stopCamera);

  const { finalBreath, finishPostMeasurement, hideValues } = useSessionStore();
  const [extraBreath, setExtraBreath] = useState(false);
  const extraBreathRef = useRef(false);

  useEffect(() => {
    if (!finalBreath) return;
    if (!cameraStream) {
      void finishPostMeasurement();
      return;
    }
    const timeout = window.setTimeout(() => void finishPostMeasurement(), 8000);
    return () => window.clearTimeout(timeout);
  }, [finalBreath, finishPostMeasurement, cameraStream]);

  // Match baseline duration when available for fair before/after conditions
  const totalSeconds =
    currentSession?.baseline?.durationSeconds && currentSession.baseline.durationSeconds >= 30
      ? currentSession.baseline.durationSeconds
      : settings.postDurationSeconds + MEASUREMENT_PACKET_GRACE_SECONDS;

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const completedRef = useRef(false);

  useEffect(() => {
    completedRef.current = false;
    const startMs = measurementStartMs || Date.now();
    const interval = window.setInterval(() => {
      const elapsed = (Date.now() - startMs) / 1000;
      setElapsedSeconds(elapsed);
      if (elapsed >= totalSeconds && !completedRef.current) {
        completedRef.current = true;
        window.clearInterval(interval);
        void completePostMeasurement(totalSeconds, extraBreathRef.current);
      }
    }, 250);
    return () => window.clearInterval(interval);
  }, [measurementStartMs, totalSeconds, completePostMeasurement]);

  const isRunning = Boolean(cameraStream) && !live.lastError;

  const pulseQuality = evaluateMetricQuality(live.pulse, {
    isRunning,
    elapsedSeconds,
    minWindowSeconds: MEASUREMENT_WINDOWS_SECONDS.pulseRate,
    validationCode: live.validationCode,
    hasError: Boolean(live.lastError),
  });

  const breathingQuality = evaluateMetricQuality(live.breathingRate, {
    isRunning,
    elapsedSeconds,
    minWindowSeconds: MEASUREMENT_WINDOWS_SECONDS.breathingRate,
    validationCode: live.validationCode,
    hasError: Boolean(live.lastError),
  });

  const hrvQuality = evaluateMetricQuality(live.hrv, {
    isRunning,
    elapsedSeconds,
    minWindowSeconds: MEASUREMENT_WINDOWS_SECONDS.hrv,
    validationCode: live.validationCode,
    hasError: Boolean(live.lastError),
  });

  if (finalBreath) return <div className="mx-auto max-w-3xl space-y-4">
    <h2 className="mh-title text-white">One more breath with Tuckfern</h2>
    <p className="text-sm text-slate-300">The camera stops after this eight-second preview.</p>
    <SessionBreathMirror />
    <button className="welcome-primary" onClick={() => void finishPostMeasurement()}>Continue and turn camera off</button>
  </div>;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-medium uppercase tracking-wider text-accent-moss-soft">
            Step 3 of 3 · Post-exercise measurement
          </span>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-white">
            Let&apos;s check your measurements again
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Rest quietly and breathe naturally so this window matches your baseline.
          </p>
        </div>

        <CircularTimer
          elapsedSeconds={elapsedSeconds}
          totalSeconds={totalSeconds}
          label="remaining"
          size={112}
        />
      </div>

      {cameraError && (
        <div
          role="alert"
          className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-rose-500/40 bg-rose-950/40 p-4 text-xs text-rose-100"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
            <div>
              <p className="font-semibold">SmartSpectra measurement stopped</p>
              <p className="mt-0.5 text-rose-100/85">{cameraError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (!completedRef.current) {
                completedRef.current = true;
                void completePostMeasurement(elapsedSeconds, extraBreathRef.current);
              }
            }}
            className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 transition hover:bg-slate-700"
          >
            Continue to reflection
          </button>
        </div>
      )}

      <SessionBreathMirror compact />

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <CameraPreview
            stream={cameraStream}
            quality={live.overallQuality}
            hint={live.validationHint}
            onStopCamera={() => void stopCamera()}
            compact
          />
        </div>

        <div hidden={hideValues} className={hideValues ? "hidden" : "grid gap-4 sm:grid-cols-2 lg:col-span-7"}>
          <SignalCard
            title="Pulse rate"
            unit="BPM"
            icon={<HeartPulse className="h-4 w-4" aria-hidden="true" />}
            value={live.pulse?.value}
            quality={pulseQuality}
            windowSeconds={MEASUREMENT_WINDOWS_SECONDS.pulseRate}
            elapsedSeconds={elapsedSeconds}
            confidence={live.pulse?.confidence}
          />

          <SignalCard
            title="Breathing rate"
            unit="breaths/min"
            icon={<Wind className="h-4 w-4" aria-hidden="true" />}
            value={live.breathingRate?.value}
            quality={breathingQuality}
            windowSeconds={MEASUREMENT_WINDOWS_SECONDS.breathingRate}
            elapsedSeconds={elapsedSeconds}
            confidence={live.breathingRate?.confidence}
          />

          <div className="sm:col-span-2">
            <SignalCard
              title="Heart rate variability (optional)"
              unit="ms RMSSD"
              subtitle="Only compared when both windows reach ~60s stably"
              icon={<Activity className="h-4 w-4" aria-hidden="true" />}
              value={live.hrv?.rmssd}
              secondaryText={
                hrvQuality === 'AVAILABLE' && live.hrv
                  ? `SDNN: ${live.hrv.sdnn} ms · Mean NN: ${live.hrv.meanNn} ms`
                  : undefined
              }
              quality={hrvQuality}
              windowSeconds={MEASUREMENT_WINDOWS_SECONDS.hrv}
              elapsedSeconds={elapsedSeconds}
              confidence={live.hrv?.confidence}
            />
          </div>
        </div>
      </div>


      <div className="flex flex-wrap items-center gap-4">
        <ValuesToggle />
        {cameraStream && <label className="text-sm text-slate-200">
          <input type="checkbox" className="mr-2" checked={extraBreath} onChange={event => {
            extraBreathRef.current = event.target.checked;
            setExtraBreath(event.target.checked);
          }} />One more breath with Tuckfern after measurement
        </label>}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={() => void cancelSession()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/70 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:border-rose-400/50 hover:bg-rose-950/40 hover:text-rose-100"
        >
          <StopCircle className="h-4 w-4" aria-hidden="true" />
          Stop measurement
        </button>

        <button
          type="button"
          disabled={elapsedSeconds < 15}
          onClick={() => {
            if (!completedRef.current) {
              completedRef.current = true;
              void completePostMeasurement(elapsedSeconds, extraBreathRef.current);
            }
          }}
          className="rounded-xl border border-slate-700/80 bg-slate-900/60 px-4 py-2.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800/70 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Finish early and review summary
        </button>
      </div>
    </div>
  );
};
