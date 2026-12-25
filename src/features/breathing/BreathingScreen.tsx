import { Companion, ValuesToggle } from '@/components/Companion';
import { Garden, gardenIncrement, liveReading } from '@/features/breathing/Garden';
import React, { useEffect, useRef, useState } from 'react';
import { Camera, Check, HeartPulse, StopCircle, Volume2, VolumeX, Wind } from 'lucide-react';
import { BreathingGuide } from '@/components/BreathingGuide';
import { DiagnosticsDrawer } from '@/components/DiagnosticsDrawer';
import { SignalQualityBadge } from '@/components/SignalQualityBadge';
import { SignalWaveform } from '@/components/SignalWaveform';
import { CameraPreview } from '@/components/CameraPreview';
import { SessionBreathMirror } from '@/features/breathing/BreathMirror';
import { MIRROR_TIMEOUT_MS } from '@/services/smartspectra/breath-mirror';
import { isCaptureClear } from '@/services/smartspectra/signal-quality';
import { useSessionStore } from '@/store/session-store';
import { playBreathingCue } from '@/utils/audio-cues';
import { getExerciseDefinition } from '@/utils/constants';
import { formatSeconds } from '@/utils/format';

export const BreathingScreen: React.FC = () => {
  const currentSession = useSessionStore((s) => s.currentSession);
  const cameraError = useSessionStore((s) => s.cameraError);
  const cameraStream = useSessionStore((s) => s.cameraStream);
  const stopCamera = useSessionStore((s) => s.stopCamera);
  const live = useSessionStore((s) => s.live);
  const settings = useSessionStore((s) => s.settings);
  const updateSettings = useSessionStore((s) => s.updateSettings);
  const measurementStartMs = useSessionStore((s) => s.measurementStartMs);
  const finishBreathingExercise = useSessionStore((s) => s.finishBreathingExercise);
  const cancelSession = useSessionStore((s) => s.cancelSession);

  const isTimerOnly = currentSession?.mode === 'TIMER_ONLY';
  const baseExercise = getExerciseDefinition(currentSession?.exerciseType ?? 'GUIDED_SLOW');
  const exercise =
    baseExercise.id === 'GUIDED_SLOW'
      ? {
          ...baseExercise,
          inhaleSeconds: settings.inhaleSeconds,
          exhaleSeconds: settings.exhaleSeconds,
        }
      : baseExercise;

  const totalSeconds = currentSession?.exerciseDurationSeconds ?? exercise.defaultDurationSeconds;
  const { gardenMs, hideValues } = useSessionStore();
  useEffect(() => {
    let previous = performance.now();
    let wasTracking = false;
    const interval = window.setInterval(() => {
      const { live, gardenMs, cameraActive } = useSessionStore.getState();
      if (isTimerOnly) {
        const elapsed = Math.min(totalSeconds * 1000, Math.max(0, Date.now() - measurementStartMs));
        useSessionStore.setState({ gardenMs: elapsed });
        return;
      }
      const now = performance.now();
      const tracking = cameraActive && Boolean(liveReading(live, Date.now()));
      const increment = gardenIncrement(wasTracking, tracking, now - previous);
      if (increment) useSessionStore.setState({ gardenMs: gardenMs + increment });
      previous = now;
      wasTracking = tracking;
    }, 250);
    return () => window.clearInterval(interval);
  }, [isTimerOnly, measurementStartMs, totalSeconds]);

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [showFraming, setShowFraming] = useState(false);
  const completedRef = useRef(false);
  const lastPhaseRef = useRef<'inhale' | 'exhale' | null>(null);

  // Detect OS prefers-reduced-motion as well as user toggle
  const prefersReducedOs =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const reducedMotion = settings.reducedMotion || prefersReducedOs;

  useEffect(() => {
    completedRef.current = false;
    lastPhaseRef.current = null;
    const startMs = measurementStartMs || Date.now();
    const interval = window.setInterval(() => {
      const elapsed = (Date.now() - startMs) / 1000;
      setElapsedSeconds(elapsed);

      if (exercise.hasCadence && settings.audioCuesEnabled && elapsed < totalSeconds) {
        const cycle = exercise.inhaleSeconds + exercise.exhaleSeconds;
        const phase: 'inhale' | 'exhale' =
          elapsed % cycle < exercise.inhaleSeconds ? 'inhale' : 'exhale';
        if (lastPhaseRef.current !== phase) {
          lastPhaseRef.current = phase;
          playBreathingCue(phase);
        }
      }

      if (elapsed >= totalSeconds && !completedRef.current) {
        completedRef.current = true;
        window.clearInterval(interval);
        finishBreathingExercise(totalSeconds);
      }
    }, 100);
    return () => window.clearInterval(interval);
  }, [
    measurementStartMs,
    totalSeconds,
    finishBreathingExercise,
    exercise.hasCadence,
    exercise.inhaleSeconds,
    exercise.exhaleSeconds,
    settings.audioCuesEnabled,
  ]);

  const progressPct = Math.min(100, (elapsedSeconds / totalSeconds) * 100);
  const now = Date.now();
  const captureClear = !cameraError && isCaptureClear(live.processingStatus, live.validationCode);
  const traceFresh = captureClear && live.lastTraceAt !== undefined &&
    now - live.lastTraceAt < MIRROR_TIMEOUT_MS;

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-medium uppercase tracking-wider text-accent-moss-soft">
            Take a moment · {exercise.label}
          </span>
          <h2 className="mt-0.5 text-2xl font-semibold tracking-tight text-white">
            Breathe at a comfortable pace
          </h2>
        </div>

        <div className="flex items-center gap-2.5">
          {exercise.hasCadence && (
            <button
              type="button"
              onClick={() =>
                updateSettings({ audioCuesEnabled: !settings.audioCuesEnabled })
              }
              aria-pressed={settings.audioCuesEnabled}
              title={
                settings.audioCuesEnabled
                  ? 'Mute breathing audio cues'
                  : 'Enable gentle inhale/exhale audio cues'
              }
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                settings.audioCuesEnabled
                  ? 'border-accent-moss/50 bg-accent-moss/20 text-accent-moss-soft'
                  : 'border-slate-700/80 bg-slate-900/60 text-slate-300 hover:text-white'
              }`}
            >
              {settings.audioCuesEnabled ? (
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {settings.audioCuesEnabled ? 'Audio on' : 'Audio off'}
              </span>
            </button>
          )}
          {!isTimerOnly && <SignalQualityBadge state={live.overallQuality} />}
          <span className="rounded-xl border border-slate-700/80 bg-slate-900/70 px-3 py-1.5 text-sm font-semibold text-white tabular-nums">
            {formatSeconds(totalSeconds - elapsedSeconds)}
          </span>
        </div>
      </div>

      <div className={`grid gap-4 ${isTimerOnly ? '' : 'md:grid-cols-2'}`}>
        <section className="glass-card rounded-[1.65rem] px-5 py-5 sm:px-6" aria-labelledby="guide-heading">
          <h3 id="guide-heading" className="text-sm font-semibold text-white">Breathing guide</h3>
          <BreathingGuide exercise={exercise} elapsedSeconds={elapsedSeconds} reducedMotion={reducedMotion} />
        </section>
        {isTimerOnly && <Companion pose="resting">Camera off. Follow the guide at a comfortable pace.</Companion>}
        {!isTimerOnly && <SessionBreathMirror />}
      </div>

      <Garden milliseconds={gardenMs} timed={isTimerOnly} />
      {!isTimerOnly && <ValuesToggle />}
      {cameraStream && (
        <section className="glass-card space-y-3 rounded-2xl px-5 py-3">
          <button type="button" aria-expanded={showFraming} onClick={() => setShowFraming(!showFraming)}
            className="inline-flex items-center gap-2 py-1 text-sm font-semibold text-accent-moss-soft">
            <Camera className="h-4 w-4" aria-hidden="true" />
            {showFraming ? 'Hide camera preview' : 'Check camera framing and help tracking'}
          </button>
          {showFraming && (
            <CameraPreview stream={cameraStream} quality={live.overallQuality} hint={live.validationHint}
              onStopCamera={() => void stopCamera()} compact showCameraTools reducedMotion={reducedMotion} />
          )}
        </section>
      )}

      <div className="glass-card rounded-2xl px-5 py-4">
        {!isTimerOnly && !hideValues && (
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-700/70 bg-slate-900/60 px-3.5 py-1.5 text-xs">
              <HeartPulse className="h-3.5 w-3.5 text-accent-pear-soft" aria-hidden="true" />
              <span className="text-slate-400">Pulse:</span>
              <span className="font-semibold text-white tabular-nums">
                {captureClear && live.pulse?.stable ? `${Math.round(live.pulse.value)} BPM` : 'Measuring…'}
              </span>
            </div>

            <div className="inline-flex items-center gap-2 rounded-full border border-slate-700/70 bg-slate-900/60 px-3.5 py-1.5 text-xs">
              <Wind className="h-3.5 w-3.5 text-accent-moss-soft" aria-hidden="true" />
              <span className="text-slate-400">Breathing:</span>
              <span className="font-semibold text-white tabular-nums">
                {captureClear && live.breathingRate?.stable
                  ? `${live.breathingRate.value} /min`
                  : 'Measuring…'}
              </span>
            </div>
          </div>
        )}

        {/* Session progress bar */}
        <div className="space-y-1">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800/90">
            <div
              className="h-full rounded-full bg-accent-pear transition-all duration-150"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>Exercise progress</span>
            <span className="tabular-nums">
              {formatSeconds(elapsedSeconds)} / {formatSeconds(totalSeconds)}
            </span>
          </div>
        </div>
      </div>

      {/* Separate live SmartSpectra breathing waveform panel */}
      {!isTimerOnly && (
        <SignalWaveform points={traceFresh ? live.waveform : []} chestStable={live.chestStable}
          abdomenStable={live.abdomenStable} height={140} />
      )}

      {!isTimerOnly && cameraError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-2.5 text-xs text-rose-100"
        >
          <span>
            <strong>SmartSpectra sensing paused:</strong> {cameraError}
          </span>
          <button
            type="button"
            onClick={() => {
              if (!completedRef.current) {
                completedRef.current = true;
                finishBreathingExercise(elapsedSeconds);
              }
            }}
            className="rounded-lg bg-slate-800 px-3 py-1 text-xs font-medium text-slate-100 transition hover:bg-slate-700"
          >
            Continue to reflection
          </button>
        </div>
      )}

      {!isTimerOnly && !cameraError && live.overallQuality === 'LOW_QUALITY' && (
        <div
          role="status"
          className="rounded-xl border border-amber-500/35 bg-amber-950/30 px-4 py-2.5 text-xs text-amber-100"
        >
          {live.validationHint}
        </div>
      )}

      {!isTimerOnly && <DiagnosticsDrawer />}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={() => void cancelSession()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/70 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:border-rose-400/50 hover:bg-rose-950/40 hover:text-rose-100"
        >
          <StopCircle className="h-4 w-4" aria-hidden="true" />
          Cancel session
        </button>

        <button
          type="button"
          onClick={() => {
            if (!completedRef.current) {
              completedRef.current = true;
              finishBreathingExercise(elapsedSeconds);
            }
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-accent-moss/20 border border-accent-moss/50 px-5 py-2.5 text-sm font-semibold text-accent-moss-soft transition hover:bg-accent-moss hover:text-slate-950"
        >
          <Check className="h-4 w-4" aria-hidden="true" />
          Finish exercise
        </button>
      </div>
    </div>
  );
};
