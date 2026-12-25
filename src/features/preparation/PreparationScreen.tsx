import { SessionBreathMirror } from '@/features/breathing/BreathMirror';
import React, { useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  HeartPulse,
  Info,
  Wind,
} from 'lucide-react';
import { ReadinessScale } from '@/components/ReadinessScale';
import { useSessionStore } from '@/store/session-store';
import { EXERCISES, getScenarioDefinition } from '@/utils/constants';
import { isUsableMeasurement } from '@/services/smartspectra/signal-quality';

const DURATION_OPTIONS = [60, 90, 120, 180, 420];

export const PreparationScreen: React.FC = () => {
  const sessionState = useSessionStore((s) => s.sessionState);
  const currentSession = useSessionStore((s) => s.currentSession);
  const settings = useSessionStore((s) => s.settings);

  const proceedToSelfAssessment = useSessionStore((s) => s.proceedToSelfAssessment);
  const setSelfAssessmentBefore = useSessionStore((s) => s.setSelfAssessmentBefore);
  const selectExercise = useSessionStore((s) => s.selectExercise);
  const startBreathingExercise = useSessionStore((s) => s.startBreathingExercise);
  const updateSettings = useSessionStore((s) => s.updateSettings);
  const addRoutine = useSessionStore((s) => s.addRoutine);
  const cameraActive = useSessionStore(s => s.cameraActive);
  const stopCamera = useSessionStore(s => s.stopCamera);
  const goBack = useSessionStore((s) => s.goBack);

  const [routineName, setRoutineName] = useState('');
  const [routineSaved, setRoutineSaved] = useState(false);

  const isTimerOnly = currentSession?.mode === 'TIMER_ONLY';
  const baseline = currentSession?.baseline;
  const scenario = getScenarioDefinition(currentSession?.scenario ?? 'INTERVIEW');

  const selectedExerciseId = currentSession?.exerciseType ?? 'GUIDED_SLOW';
  const context = useSessionStore(s => s.context);
  const selectedDuration = currentSession?.exerciseDurationSeconds ?? 120;

  if (sessionState === 'BASELINE_READY' && !isTimerOnly) {
    const pulseOk = isUsableMeasurement(baseline?.pulseRate);
    const breathOk = isUsableMeasurement(baseline?.breathingRate);
    const hrvOk = isUsableMeasurement(baseline?.hrv);

    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <span className="text-xs font-medium uppercase tracking-wider text-accent-moss-soft">
            {scenario.label} · Baseline captured
          </span>
          <h2 tabIndex={-1} className="mt-1 text-2xl font-semibold tracking-tight text-white">
            Your initial measurements are ready.
          </h2>
          <p className="mt-1.5 text-sm text-slate-400">
            Let&apos;s take a short moment to prepare before you begin.
          </p>
        </div>

        <SessionBreathMirror compact />

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="glass-card rounded-2xl p-4">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <HeartPulse className="h-4 w-4 text-accent-pear-soft" aria-hidden="true" />
              Pulse rate
            </div>
            <p className="mt-2 text-2xl font-semibold text-white tabular-nums">
              {pulseOk ? `${Math.round(baseline!.pulseRate!.value)} BPM` : 'Unavailable'}
            </p>
          </div>

          <div className="glass-card rounded-2xl p-4">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Wind className="h-4 w-4 text-accent-moss-soft" aria-hidden="true" />
              Breathing rate
            </div>
            <p className="mt-2 text-2xl font-semibold text-white tabular-nums">
              {breathOk ? `${baseline!.breathingRate!.value} /min` : 'Unavailable'}
            </p>
          </div>

          <div className="glass-card rounded-2xl p-4">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Activity className="h-4 w-4 text-accent-pear-soft" aria-hidden="true" />
              HRV (RMSSD)
            </div>
            <p className="mt-2 text-2xl font-semibold text-white tabular-nums">
              {hrvOk ? `${baseline!.hrv!.rmssd} ms` : 'Unavailable'}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-slate-700/70 bg-slate-900/50 p-3.5 text-xs text-slate-300">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent-moss-soft" aria-hidden="true" />
          <span>
            These numbers are simply your personal starting point from this{' '}
            {baseline?.durationSeconds ?? 60}s capture — not a score or emotional judgment.
          </span>
        </div>

        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={() => void goBack()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/70 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800/60"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Re-check camera
          </button>

          <button
            type="button"
            onClick={proceedToSelfAssessment}
            className="inline-flex items-center gap-2 rounded-xl bg-accent-pear px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-pear-soft hover:text-slate-950"
          >
            Continue to preparation
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <span className="text-xs font-medium uppercase tracking-wider text-accent-moss-soft">
          {scenario.label}{context.goal ? ' · ' + context.goal : ''} {isTimerOnly ? '· Timer-only mode' : '· Step 2 of 3'}
        </span>
        <h2 tabIndex={-1} className="mt-1 text-2xl font-semibold tracking-tight text-white">
          Personal preparation check-in
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Check in with how prepared you feel and choose a comfortable breathing routine.
        </p>
      </div>

      {isTimerOnly ? (
        <p className="text-sm text-slate-300">Camera off. This session uses the breathing guide and timer.</p>
      ) : (
        <div className="space-y-2">
          <SessionBreathMirror compact />
          {cameraActive && <button className="mh-choice" type="button" onClick={() => void stopCamera()}>Turn camera off</button>}
        </div>
      )}

      {/* Self-assessment */}
      <div className="glass-card rounded-2xl p-5">
        <ReadinessScale
          value={currentSession?.selfAssessmentBefore}
          onChange={setSelfAssessmentBefore}
        />
      </div>

      {/* Exercise choice */}
      <div className="glass-card space-y-4 rounded-2xl p-5">
        <div>
          <h3 className="text-base font-semibold text-white">
            Choose a breathing exercise
          </h3>
          <p className="mt-1 text-xs text-slate-400">
            Never force a breathing pattern or continue if an exercise causes discomfort.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {EXERCISES.map((ex) => {
            const active = selectedExerciseId === ex.id;
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => selectExercise(ex.id, selectedDuration)}
                aria-pressed={active}
                className={`rounded-xl border p-3.5 text-left transition ${
                  active
                    ? 'border-accent-pear bg-accent-pear/15 text-white'
                    : 'border-slate-700/70 bg-slate-900/45 text-slate-300 hover:border-slate-500'
                }`}
              >
                <p className="text-sm font-semibold">{ex.label}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  {ex.description}
                </p>
                {ex.hasCadence && (
                  <p className="mt-2 text-[11px] font-medium text-accent-moss-soft">
                    {ex.id === 'GUIDED_SLOW'
                      ? `${settings.inhaleSeconds}s in · ${settings.exhaleSeconds}s out`
                      : `${ex.inhaleSeconds}s in · ${ex.exhaleSeconds}s out`}
                  </p>
                )}
              </button>
            );
          })}
        </div>

        {selectedExerciseId === 'GUIDED_SLOW' && (
          <div className="grid gap-4 rounded-xl border border-slate-800 bg-slate-950/40 p-3.5 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between text-xs text-slate-300">
                <label htmlFor="inhale-range">Inhale duration</label>
                <span className="font-semibold tabular-nums">{settings.inhaleSeconds}s</span>
              </div>
              <input
                id="inhale-range"
                type="range"
                min={3}
                max={6}
                step={1}
                value={settings.inhaleSeconds}
                onChange={(e) => updateSettings({ inhaleSeconds: Number(e.target.value) })}
                className="mt-2 w-full accent-pear-400"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs text-slate-300">
                <label htmlFor="exhale-range">Exhale duration</label>
                <span className="font-semibold tabular-nums">{settings.exhaleSeconds}s</span>
              </div>
              <input
                id="exhale-range"
                type="range"
                min={4}
                max={8}
                step={1}
                value={settings.exhaleSeconds}
                onChange={(e) => updateSettings({ exhaleSeconds: Number(e.target.value) })}
                className="mt-2 w-full accent-teal-400"
              />
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <span className="text-xs font-medium text-slate-300">Exercise duration</span>
          <div className="flex items-center gap-1.5">
            {DURATION_OPTIONS.map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => selectExercise(selectedExerciseId, sec)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition tabular-nums ${
                  selectedDuration === sec
                    ? 'bg-accent-moss/25 text-accent-moss-soft border border-accent-moss/50'
                    : 'bg-slate-900/60 text-slate-400 border border-slate-800 hover:text-slate-200'
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>
        </div>

        {/* Save current setup as a reusable routine (FR-023) */}
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-800/80 pt-3">
          <input
            type="text"
            value={routineName}
            onChange={(e) => {
              setRoutineName(e.target.value);
              if (routineSaved) setRoutineSaved(false);
            }}
            placeholder="Name this setup as a routine (optional)…"
            className="min-w-[200px] flex-1 rounded-lg border border-slate-700/80 bg-slate-950/50 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-accent-pear focus:outline-none"
          />
          <button
            type="button"
            disabled={!routineName.trim()}
            onClick={() => {
              addRoutine({
                name: routineName.trim(),
                scenario: currentSession?.scenario ?? 'INTERVIEW',
                baselineDurationSeconds: settings.baselineDurationSeconds,
                exerciseType: selectedExerciseId,
                exerciseDurationSeconds: selectedDuration,
                inhaleSeconds: settings.inhaleSeconds,
                exhaleSeconds: settings.exhaleSeconds,
              });
              setRoutineSaved(true);
              setRoutineName('');
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-accent-pear hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            {routineSaved ? 'Routine saved!' : 'Save routine'}
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={() => void goBack()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/70 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800/60"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back
        </button>

        <button
          type="button"
          disabled={!currentSession?.selfAssessmentBefore}
          onClick={startBreathingExercise}
          className="inline-flex items-center gap-2 rounded-xl bg-accent-pear px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-pear-soft hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-45"
        >
          Begin breathing exercise
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
