import { Companion } from '@/components/Companion';
import { Garden } from '@/features/breathing/Garden';
import React from 'react';
import {
  Bookmark,
  CheckCircle2,
  Download,
  History,
  MessageSquare,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import {
  buildMetricComparisons,
  formatDelta,
  generateSessionNotes,
} from '@/services/session/comparison';
import { useSessionStore } from '@/store/session-store';
import {
  getExerciseDefinition,
  getScenarioDefinition,
  READINESS_LABELS,
} from '@/utils/constants';
import { downloadTextFile, formatSessionSummaryMarkdown } from '@/utils/export';
import { CLARITY_LABELS, SCENARIO_PRACTICE } from '@/utils/warmup-prompts';

export const SessionSummaryScreen: React.FC = () => {
  const gardenMs = useSessionStore(s => s.gardenMs);
  const context = useSessionStore(s => s.context);
  const currentSession = useSessionStore((s) => s.currentSession);
  const sessionSavedFlag = useSessionStore((s) => s.sessionSavedFlag);
  const saveCurrentSession = useSessionStore((s) => s.saveCurrentSession);
  const cancelSession = useSessionStore((s) => s.cancelSession);
  const startNewFlow = useSessionStore((s) => s.startNewFlow);
  const setOverlay = useSessionStore((s) => s.setOverlay);

  if (!currentSession) return null;

  const isTimerOnly = currentSession.mode === 'TIMER_ONLY';
  const scenario = getScenarioDefinition(currentSession.scenario);
  const exercise = getExerciseDefinition(currentSession.exerciseType ?? 'GUIDED_SLOW');

  const comparisons = buildMetricComparisons(
    currentSession.baseline,
    currentSession.postExercise
  );
  const notes = generateSessionNotes({
    comparisons,
    selfBefore: currentSession.selfAssessmentBefore,
    selfAfter: currentSession.selfAssessmentAfter,
    isTimerOnly,
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-accent-moss-soft">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Session complete · {scenario.label}
          </span>
          <h2 className="mt-1 text-3xl font-semibold tracking-tight text-white">
            Your preparation session
          </h2>
          <p className="mt-1 text-sm text-slate-300">{scenario.closingNote}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              downloadTextFile(
                `readyroom-${currentSession.id}.md`,
                formatSessionSummaryMarkdown(currentSession),
                'text/markdown;charset=utf-8'
              )
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/70 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-slate-500 hover:text-white"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export (.md)
          </button>

          <button
            type="button"
            onClick={() => void saveCurrentSession()}
            disabled={sessionSavedFlag}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition ${
              sessionSavedFlag
                ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200 cursor-default'
                : 'border-slate-700 bg-slate-900/70 text-slate-200 hover:border-accent-pear hover:text-white'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            {sessionSavedFlag ? 'Saved locally' : 'Save summary locally'}
          </button>
        </div>
      </div>

      {/* Physiological Snapshot (Before vs After) */}
      <div className="glass-card rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
              Physiological snapshot
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              {isTimerOnly
                ? 'Timer-only session — no biometric readings were captured.'
                : 'Compares only metrics that stabilized reliably in both periods.'}
            </p>
          </div>
          <span className="rounded-full border border-slate-700/80 bg-slate-900/70 px-3 py-1 text-[11px] text-slate-300">
            Exercise: {exercise.label} ({currentSession.exerciseDurationSeconds ?? 0}s)
          </span>
        </div>

        {!isTimerOnly && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 pr-4 font-medium">Signal</th>
                  <th className="py-2.5 px-4 font-medium text-right">Before</th>
                  <th className="py-2.5 px-4 font-medium text-right">After</th>
                  <th className="py-2.5 pl-4 font-medium text-right">Change</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {comparisons.map((row) => (
                  <tr key={row.key}>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-slate-100">{row.label}</p>
                      <p className="text-[11px] text-slate-500">{row.unit}</p>
                    </td>
                    <td className="py-3 px-4 text-right font-semibold tabular-nums text-slate-200">
                      {row.before !== undefined ? row.before : '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold tabular-nums text-slate-200">
                      {row.after !== undefined ? row.after : '—'}
                    </td>
                    <td className="py-3 pl-4 text-right text-xs font-medium tabular-nums text-slate-300">
                      {row.comparable ? formatDelta(row.delta, row.unit) : 'Unavailable'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Subjective self-assessment (kept strictly separate from physiological data) */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="glass-card rounded-2xl p-5">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
            Your self-assessment
          </h3>
          <p className="mt-0.5 text-xs text-slate-400">
            Self-reported separately from measured signals
          </p>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-800 bg-slate-950/45 p-3">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">Before</p>
              <p className="mt-1 text-2xl font-semibold text-white tabular-nums">
                {currentSession.selfAssessmentBefore ?? '—'}
                {currentSession.selfAssessmentBefore && (
                  <span className="text-sm font-normal text-slate-400"> / 5</span>
                )}
              </p>
              {currentSession.selfAssessmentBefore && (
                <p className="mt-0.5 text-[11px] text-slate-400">
                  {READINESS_LABELS[currentSession.selfAssessmentBefore]}
                </p>
              )}
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/45 p-3">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">After</p>
              <p className="mt-1 text-2xl font-semibold text-accent-moss-soft tabular-nums">
                {currentSession.selfAssessmentAfter ?? '—'}
                {currentSession.selfAssessmentAfter && (
                  <span className="text-sm font-normal text-slate-400"> / 5</span>
                )}
              </p>
              {currentSession.selfAssessmentAfter && (
                <p className="mt-0.5 text-[11px] text-slate-400">
                  {READINESS_LABELS[currentSession.selfAssessmentAfter]}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Neutral descriptive session notes */}
        <div className="glass-card rounded-2xl p-5">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
            Your session notes
          </h3>
          <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-200">
            {notes.map((line, i) => (
              <li key={i} className="flex items-start gap-2">
                <span
                  className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-pear-soft"
                  aria-hidden="true"
                />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <Garden milliseconds={gardenMs} timed={isTimerOnly} />
      <Companion pose="studying">{context.goal ? `Ready to practice? Your focus is ${context.goal.toLowerCase()}.` : 'Ready to rehearse your next step?'}</Companion>

      {/* Optional spoken warm-up (strictly separate, camera/mic off) */}
      <div className="glass-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-pear/20 text-accent-pear-soft">
            <MessageSquare className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-white">
              {currentSession.warmUp
                ? 'Optional warm-up completed'
                : 'Put your preparation into practice'}
            </h3>
            {currentSession.warmUp ? (
              <p className="mt-1 text-xs text-slate-300">
                &ldquo;{currentSession.warmUp.promptText}&rdquo; ·{' '}
                {currentSession.warmUp.durationSeconds}s
                {currentSession.warmUp.clarityRating
                  ? ` · Self-rated clarity: ${currentSession.warmUp.clarityRating}/5 (${CLARITY_LABELS[currentSession.warmUp.clarityRating]})`
                  : ''}
              </p>
            ) : (
              <p className="mt-1 text-xs text-slate-400">
                Camera off. Take 60 seconds to rehearse out loud.
              </p>
            )}
          </div>
        </div>

        <button
          id="practice-from-summary"
          type="button"
          onClick={() => setOverlay('coach')}
          className="rounded-xl border border-accent-pear/45 bg-accent-pear/15 px-4 py-2 text-xs font-semibold text-accent-pear-soft transition hover:bg-accent-pear hover:text-white"
        >
          {currentSession.scenario === 'EXAM' && context.track === 'Written exam' ? 'Plan my first answer' : SCENARIO_PRACTICE[currentSession.scenario].action}
        </button>
      </div>

      {/* Explicit non-interpretation notice */}
      <div className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-950/45 px-4 py-3 text-xs text-slate-400">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent-moss-soft" aria-hidden="true" />
        <span>
          MomentHush describes observed changes only. It does not infer confidence,
          anxiety, emotional state, or readiness from physiological signals.
          Unavailable values are shown as <strong className="text-slate-300">—</strong>{' '}
          rather than substituted.
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={startNewFlow}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/60 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-slate-800/70"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Prepare for another moment
          </button>

          <button
            type="button"
            onClick={() => setOverlay('history')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900/60 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-slate-800/70"
          >
            <History className="h-4 w-4" aria-hidden="true" />
            View previous sessions
          </button>
        </div>

        <button
          type="button"
          onClick={() => void cancelSession()}
          className="rounded-xl bg-accent-pear px-7 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-pear-soft hover:text-slate-950"
        >
          Done
        </button>
      </div>
    </div>
  );
};
