import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Download,
  Trash2,
  X,
} from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  buildReadinessTrends,
  buildVitalsTrends,
  computeHistoryStats,
} from '@/services/session/trends';
import { useSessionStore } from '@/store/session-store';
import type { PreparationScenario } from '@/types/session';
import {
  getExerciseDefinition,
  getScenarioDefinition,
  SCENARIOS,
} from '@/utils/constants';
import { downloadTextFile, formatSessionSummaryMarkdown } from '@/utils/export';
import { formatSessionDate } from '@/utils/format';

export const HistoryPanel: React.FC = () => {
  const savedSessions = useSessionStore((s) => s.savedSessions);
  const removeSession = useSessionStore((s) => s.removeSession);
  const clearAllHistory = useSessionStore((s) => s.clearAllHistory);
  const setOverlay = useSessionStore((s) => s.setOverlay);

  const [scenarioFilter, setScenarioFilter] = useState<'ALL' | PreparationScenario>('ALL');

  const filteredSessions = useMemo(
    () =>
      scenarioFilter === 'ALL'
        ? savedSessions
        : savedSessions.filter((s) => s.scenario === scenarioFilter),
    [savedSessions, scenarioFilter]
  );

  const stats = useMemo(() => computeHistoryStats(filteredSessions), [filteredSessions]);
  const readinessTrends = useMemo(
    () => buildReadinessTrends(filteredSessions),
    [filteredSessions]
  );
  const vitalsTrends = useMemo(
    () => buildVitalsTrends(filteredSessions),
    [filteredSessions]
  );

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight text-white">
            Saved sessions &amp; trends
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Stored locally on this device only. No video frames or continuous waveforms
            are ever saved.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {savedSessions.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Delete all locally saved MomentHush session summaries?')) {
                  void clearAllHistory();
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-950/35 px-3 py-2 text-xs font-medium text-rose-200 transition hover:bg-rose-900/50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Delete all
            </button>
          )}
          <button
            type="button"
            onClick={() => setOverlay('none')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Close
          </button>
        </div>
      </div>

      {savedSessions.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center">
          <p className="text-sm font-medium text-slate-200">No saved sessions yet</p>
          <p className="mt-1 text-xs text-slate-400">
            After completing a session, click &ldquo;Save summary locally&rdquo; (or enable
            auto-save in Privacy &amp; Settings) to keep a personal log and view trends.
          </p>
        </div>
      ) : (
        <>
          {/* Scenario filter pills */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setScenarioFilter('ALL')}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                scenarioFilter === 'ALL'
                  ? 'border-accent-pear bg-accent-pear/20 text-white'
                  : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:text-slate-200'
              }`}
            >
              All ({savedSessions.length})
            </button>
            {SCENARIOS.map((sc) => {
              const count = savedSessions.filter((s) => s.scenario === sc.id).length;
              if (count === 0) return null;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setScenarioFilter(sc.id)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    scenarioFilter === sc.id
                      ? 'border-accent-pear bg-accent-pear/20 text-white'
                      : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {sc.shortLabel} ({count})
                </button>
              );
            })}
          </div>

          {/* Summary stats */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="glass-card rounded-2xl p-4">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Sessions saved
              </p>
              <p className="mt-1 text-2xl font-semibold text-white tabular-nums">
                {stats.totalSessions}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                {stats.biometricSessions} biometric · {stats.timerOnlySessions} timer ·{' '}
                {stats.warmupOnlySessions} warm-up
              </p>
            </div>

            <div className="glass-card rounded-2xl p-4">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Avg. self-reported readiness
              </p>
              <p className="mt-1 text-2xl font-semibold text-accent-moss-soft tabular-nums">
                {stats.avgReadinessBefore ?? '—'} → {stats.avgReadinessAfter ?? '—'}
                <span className="text-sm font-normal text-slate-400"> / 5</span>
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Based on {stats.readinessSamples} paired self-assessment
                {stats.readinessSamples === 1 ? '' : 's'}
              </p>
            </div>

            <div className="glass-card rounded-2xl p-4">
              <p className="text-[11px] uppercase tracking-wider text-slate-400">
                Most common moment
              </p>
              <p className="mt-1 text-lg font-semibold text-white">
                {stats.favoriteScenarioLabel ?? '—'}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Personal routine log only
              </p>
            </div>
          </div>

          {/* Historical trends charts (FR-021) */}
          {(readinessTrends.length >= 2 || vitalsTrends.length >= 2) && (
            <div className="grid gap-4 lg:grid-cols-2">
              {readinessTrends.length >= 2 && (
                <div className="glass-card rounded-2xl p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-accent-moss-soft" aria-hidden="true" />
                    <div>
                      <h3 className="text-sm font-semibold text-white">
                        Self-reported readiness trend
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Subjective 1–5 ratings (before vs. after)
                      </p>
                    </div>
                  </div>
                  <div className="h-48 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={readinessTrends}
                        margin={{ top: 8, right: 12, left: -24, bottom: 0 }}
                      >
                        <CartesianGrid stroke="rgba(148,163,184,0.12)" strokeDasharray="3 3" />
                        <XAxis dataKey="dateShort" stroke="#64748b" fontSize={11} />
                        <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} stroke="#64748b" fontSize={11} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0f172a',
                            border: '1px solid rgba(148,163,184,0.2)',
                            borderRadius: '0.75rem',
                            fontSize: '12px',
                            color: '#e2e8f0',
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '11px' }} />
                        <Line
                          type="monotone"
                          dataKey="before"
                          name="Before"
                          stroke="#A99DF9"
                          strokeWidth={2}
                          dot={{ r: 3 }}
                          connectNulls={false}
                        />
                        <Line
                          type="monotone"
                          dataKey="after"
                          name="After"
                          stroke="#63C7A9"
                          strokeWidth={2}
                          dot={{ r: 3 }}
                          connectNulls={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {vitalsTrends.length >= 2 && (
                <div className="glass-card rounded-2xl p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-accent-pear-soft" aria-hidden="true" />
                    <div>
                      <h3 className="text-sm font-semibold text-white">
                        Pulse trend (BPM)
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Observed stable readings only — gaps stay empty
                      </p>
                    </div>
                  </div>
                  <div className="h-48 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={vitalsTrends}
                        margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
                      >
                        <CartesianGrid stroke="rgba(148,163,184,0.12)" strokeDasharray="3 3" />
                        <XAxis dataKey="dateShort" stroke="#64748b" fontSize={11} />
                        <YAxis stroke="#64748b" fontSize={11} domain={['auto', 'auto']} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0f172a',
                            border: '1px solid rgba(148,163,184,0.2)',
                            borderRadius: '0.75rem',
                            fontSize: '12px',
                            color: '#e2e8f0',
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '11px' }} />
                        <Line
                          type="monotone"
                          dataKey="pulseBefore"
                          name="Pulse before"
                          stroke="#A99DF9"
                          strokeWidth={2}
                          dot={{ r: 3 }}
                          connectNulls={false}
                        />
                        <Line
                          type="monotone"
                          dataKey="pulseAfter"
                          name="Pulse after"
                          stroke="#63C7A9"
                          strokeWidth={2}
                          dot={{ r: 3 }}
                          connectNulls={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Session list */}
          <div className="space-y-3">
            {filteredSessions.map((session) => {
              const scenario = getScenarioDefinition(session.scenario);
              const exercise = getExerciseDefinition(
                session.exerciseType ?? 'GUIDED_SLOW'
              );
              const pBefore = session.baseline?.pulseRate?.value;
              const pAfter = session.postExercise?.pulseRate?.value;
              const bBefore = session.baseline?.breathingRate?.value;
              const bAfter = session.postExercise?.breathingRate?.value;

              return (
                <div
                  key={session.id}
                  className="glass-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-white">
                        {scenario.label}
                      </span>
                      <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-300">
                        {session.mode === 'WARMUP_ONLY'
                          ? 'Warm-up only'
                          : session.mode === 'TIMER_ONLY'
                          ? 'Timer only'
                          : 'Biometric'}
                      </span>
                      {session.mode !== 'WARMUP_ONLY' && (
                        <span className="rounded-full bg-slate-800/70 px-2 py-0.5 text-[10px] text-slate-400">
                          {exercise.label}
                        </span>
                      )}
                      {session.warmUp && session.mode !== 'WARMUP_ONLY' && (
                        <span className="rounded-full bg-accent-pear/20 px-2 py-0.5 text-[10px] text-accent-pear-soft">
                          + Warm-up
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400">
                      {formatSessionDate(session.startedAt)}
                    </p>
                    {session.warmUp && (
                      <div className="space-y-0.5">
                        <p className="max-w-md truncate text-[11px] text-slate-300/85">
                          Prompt: &ldquo;{session.warmUp.promptText}&rdquo; (
                          {session.warmUp.durationSeconds}s)
                        </p>
                        {session.warmUp.practiceStats && (
                          <p className="text-[10px] text-slate-400">
                            {session.warmUp.practiceStats.wordCount > 0
                              ? `${session.warmUp.practiceStats.wordCount}w · ${session.warmUp.practiceStats.fillerTotal} filler${session.warmUp.practiceStats.starCount === undefined ? '' : ` · ${session.warmUp.practiceStats.starCount}/4 STAR`}`
                              : ''}
                            {session.warmUp.practiceStats.rubricTotal
                              ? `${session.warmUp.practiceStats.wordCount > 0 ? ' · ' : ''}Rubric ${session.warmUp.practiceStats.rubricChecked ?? 0}/${session.warmUp.practiceStats.rubricTotal}`
                              : ''}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    {session.mode === 'BIOMETRIC' && (
                      <>
                        <div>
                          <span className="text-slate-400">Pulse: </span>
                          <span className="font-semibold tabular-nums text-slate-100">
                            {pBefore !== undefined ? Math.round(pBefore) : '—'} →{' '}
                            {pAfter !== undefined ? Math.round(pAfter) : '—'} BPM
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400">Breathing: </span>
                          <span className="font-semibold tabular-nums text-slate-100">
                            {bBefore !== undefined ? bBefore : '—'} →{' '}
                            {bAfter !== undefined ? bAfter : '—'} /min
                          </span>
                        </div>
                      </>
                    )}
                    {session.mode !== 'WARMUP_ONLY' && (
                      <div>
                        <span className="text-slate-400">Readiness: </span>
                        <span className="font-semibold tabular-nums text-accent-moss-soft">
                          {session.selfAssessmentBefore ?? '—'} →{' '}
                          {session.selfAssessmentAfter ?? '—'} / 5
                        </span>
                      </div>
                    )}
                    {session.warmUp?.clarityRating && (
                      <div>
                        <span className="text-slate-400">Clarity: </span>
                        <span className="font-semibold tabular-nums text-accent-pear-soft">
                          {session.warmUp.clarityRating} / 5
                        </span>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        downloadTextFile(
                          `readyroom-${session.id}.md`,
                          formatSessionSummaryMarkdown(session),
                          'text/markdown;charset=utf-8'
                        )
                      }
                      aria-label={`Export ${scenario.label} summary from ${formatSessionDate(session.startedAt)}`}
                      title="Export Markdown summary"
                      className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white"
                    >
                      <Download className="h-4 w-4" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => void removeSession(session.id)}
                      aria-label={`Delete ${scenario.label} session from ${formatSessionDate(session.startedAt)}`}
                      className="rounded-lg p-2 text-slate-400 transition hover:bg-rose-950/50 hover:text-rose-200"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
