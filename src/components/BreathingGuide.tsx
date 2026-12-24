import React from 'react';
import type { ExerciseDefinition } from '@/types/session';

interface BreathingGuideProps {
  exercise: ExerciseDefinition;
  elapsedSeconds: number;
  reducedMotion: boolean;
}

/**
 * Visual breathing pacer — intentionally separate from the live SmartSpectra waveform!
 * Uses a simple fixed rhythm in MVP (never claims adaptive biometric pacing).
 * Respects reduced-motion preference with calm text/bar pacing.
 */
export const BreathingGuide: React.FC<BreathingGuideProps> = ({
  exercise,
  elapsedSeconds,
  reducedMotion,
}) => {
  if (!exercise.hasCadence) {
    return (
      <div className="flex flex-col items-center justify-center py-6 text-center">
        <div className="relative flex h-52 w-52 items-center justify-center">
          <div className="absolute inset-4 rounded-full bg-accent-moss/10 blur-2xl" />
          <div className="flex h-40 w-40 flex-col items-center justify-center rounded-full border border-accent-moss/40 bg-accent-moss/15 shadow-orb">
            <span className="text-lg font-medium text-white">Breathe naturally</span>
            <span className="mt-1 text-xs text-slate-400">At your own pace</span>
          </div>
        </div>
        <p className="mt-3 max-w-xs text-xs text-slate-400">
          No enforced rhythm. Notice how your breath settles naturally.
        </p>
      </div>
    );
  }

  const cycle = exercise.inhaleSeconds + exercise.exhaleSeconds;
  const phaseTime = elapsedSeconds % cycle;
  const isInhale = phaseTime < exercise.inhaleSeconds;
  const phaseDuration = isInhale ? exercise.inhaleSeconds : exercise.exhaleSeconds;
  const phaseProgress = isInhale
    ? phaseTime / exercise.inhaleSeconds
    : (phaseTime - exercise.inhaleSeconds) / exercise.exhaleSeconds;

  // Smooth ease-in-out curve for calm orb sizing
  const eased = 0.5 - 0.5 * Math.cos(Math.PI * phaseProgress);
  const scale = isInhale ? 0.72 + eased * 0.36 : 1.08 - eased * 0.36;
  const secondsLeftInPhase = Math.ceil(phaseDuration * (1 - phaseProgress));

  return (
    <div className="flex flex-col items-center justify-center py-4 text-center">
      <div className="relative flex h-56 w-56 items-center justify-center">
        {/* Outer soft ambient glow */}
        <div
          className="breathing-orb absolute inset-3 rounded-full border border-accent-moss/25 transition-transform duration-150 ease-linear"
          style={{ transform: reducedMotion ? 'scale(0.95)' : `scale(${scale})` }}
          aria-hidden="true"
        />

        {/* Subtle reference ring */}
        <div
          className="absolute inset-4 rounded-full border border-slate-700/60"
          aria-hidden="true"
        />

        {/* Main animated breathing orb */}
        <div
          className={`breathing-orb flex h-40 w-40 flex-col items-center justify-center rounded-full border transition-transform duration-150 ease-linear ${
            isInhale
              ? 'border-accent-pear-soft/60 bg-accent-pear/15'
              : 'border-accent-moss/55 bg-accent-moss/15'
          } shadow-orb`}
          style={{ transform: reducedMotion ? 'scale(1)' : `scale(${scale})` }}
        >
          <span
            className="text-xl font-semibold tracking-tight text-white"
            aria-live="polite"
          >
            {isInhale ? 'Breathe in' : 'Breathe out'}
          </span>
          <span className="mt-1 text-sm font-medium text-slate-300 tabular-nums">
            {secondsLeftInPhase}s
          </span>
        </div>
      </div>

      {/* Reduced-motion-safe linear phase indicator */}
      <div className="mt-3 w-56 space-y-1.5">
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800/90">
          <div
            className={`h-full rounded-full transition-all duration-100 ease-linear ${
              isInhale ? 'bg-accent-pear' : 'bg-accent-moss'
            }`}
            style={{
              width: `${Math.round((isInhale ? phaseProgress : 1 - phaseProgress) * 100)}%`,
            }}
          />
        </div>
        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span>Inhale {exercise.inhaleSeconds}s</span>
          <span>Follow a comfortable rhythm</span>
          <span>Exhale {exercise.exhaleSeconds}s</span>
        </div>
      </div>
    </div>
  );
};
