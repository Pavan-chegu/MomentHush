import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  MicOff,
  Pause,
  Play,
  RotateCcw,
  Search,
  Shuffle,
  X,
} from 'lucide-react';
import { CircularTimer } from '@/components/CircularTimer';
import { analyzeAnswerClarity } from '@/services/interview/clarity-feedback';
import { useSessionStore } from '@/store/session-store';
import type { PreparationScenario, WarmUpRecord } from '@/types/session';
import { getScenarioDefinition, SCENARIOS } from '@/utils/constants';
import { libraryFor, type PracticeQuestion } from '@/services/practice';
import { CLARITY_LABELS, getPromptsForScenario } from '@/utils/warmup-prompts';

const DURATION_OPTIONS = [30, 45, 60, 90, 120];

export const WarmUpScreen: React.FC = () => {
  const currentSession = useSessionStore((s) => s.currentSession);
  const saveWarmUpRecord = useSessionStore((s) => s.saveWarmUpRecord);
  const setOverlay = useSessionStore((s) => s.setOverlay);

  const attachedToSession = Boolean(currentSession);
  const [scenario, setScenario] = useState<PreparationScenario>(
    currentSession?.scenario ?? useSessionStore.getState().standaloneScenario
  );

  // V3 studio tabs: quick single prompt vs full interview question library
  const [activeTab, setActiveTab] = useState<'practice' | 'library'>('practice');
  const [libraryCategory, setLibraryCategory] = useState<string>('ALL');
  const [difficulty, setDifficulty] = useState('All levels');
  const library = useMemo(() => libraryFor(scenario), [scenario]);
  const categories = ['ALL', ...new Set(library.map(q => q.category))];
  const [libraryQuery, setLibraryQuery] = useState('');
  const [selectedLibraryQuestion, setSelectedLibraryQuestion] =
    useState<PracticeQuestion | null>(null);

  const prompts = getPromptsForScenario(scenario);
  const [promptIndex, setPromptIndex] = useState(0);
  const [customPrompt, setCustomPrompt] = useState('');
  const [useCustom, setUseCustom] = useState(false);

  const fallbackPrompt = prompts[promptIndex % prompts.length];
  const activePromptId = useCustom
    ? 'custom'
    : selectedLibraryQuestion?.id ?? fallbackPrompt.id;
  const activePromptCategory = useCustom
    ? 'Custom prompt'
    : selectedLibraryQuestion?.categoryLabel ?? fallbackPrompt.category;
  const activePromptText = useCustom
    ? customPrompt.trim() || 'Custom spoken warm-up'
    : selectedLibraryQuestion?.prompt ?? fallbackPrompt.prompt;
  const activeHints = useCustom
    ? []
    : selectedLibraryQuestion?.structureHint ?? fallbackPrompt.structureHint;
  const activeRubric = useCustom ? [] : selectedLibraryQuestion?.rubricChecks ?? fallbackPrompt.structureHint;
  const isStarExpected = selectedLibraryQuestion?.isStarExpected ?? false;

  const [durationSeconds, setDurationSeconds] = useState(fallbackPrompt.suggestedSeconds);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [clarityRating, setClarityRating] = useState<number | undefined>(undefined);

  // Rubric checklist & optional local clarity draft analyzer (no audio/AI/cloud!)
  const [checkedRubric, setCheckedRubric] = useState<Record<number, boolean>>({});
  const [showClarityTool, setShowClarityTool] = useState(false);
  const [draftText, setDraftText] = useState('');

  const filteredQuestions = useMemo(
    () => library.filter(question => (libraryCategory === 'ALL' || question.category === libraryCategory)
      && (difficulty === 'All levels' || difficulty === question.difficulty)
      && [question.category, question.prompt].some(value => value.toLowerCase().includes(libraryQuery.trim().toLowerCase()))),
    [library, libraryCategory, libraryQuery, difficulty]
  );

  const clarityResult = useMemo(
    () => analyzeAnswerClarity(draftText, durationSeconds, isStarExpected),
    [draftText, durationSeconds, isStarExpected]
  );

  useEffect(() => {
    if (!isRunning) return;
    const startMs = Date.now() - elapsedSeconds * 1000;
    const timer = window.setInterval(() => {
      const next = (Date.now() - startMs) / 1000;
      if (next >= durationSeconds) {
        setElapsedSeconds(durationSeconds);
        setIsRunning(false);
        setIsDone(true);
        window.clearInterval(timer);
      } else {
        setElapsedSeconds(next);
      }
    }, 100);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRunning, durationSeconds]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeTab !== 'practice') return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || tag === 'button') return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (isDone) {
          setElapsedSeconds(0);
          setIsDone(false);
        }
        setIsRunning((r) => !r);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, isDone]);

  const resetPracticeProgress = (nextDuration: number) => {
    setDurationSeconds(nextDuration);
    setElapsedSeconds(0);
    setIsRunning(false);
    setIsDone(false);
    setCheckedRubric({});
  };

  const handleSelectScenario = (nextScenario: PreparationScenario) => {
    setScenario(nextScenario);
    setLibraryCategory('ALL');
    setPromptIndex(0);
    setSelectedLibraryQuestion(null);
    setUseCustom(false);
    resetPracticeProgress(getPromptsForScenario(nextScenario)[0].suggestedSeconds);
  };

  const handleShufflePrompt = () => {
    setUseCustom(false);
    setSelectedLibraryQuestion(null);
    const nextIdx = (promptIndex + 1) % prompts.length;
    setPromptIndex(nextIdx);
    resetPracticeProgress(prompts[nextIdx].suggestedSeconds);
  };

  const handlePickLibraryQuestion = (q: PracticeQuestion) => {
    setUseCustom(false);
    setSelectedLibraryQuestion(q);
    setActiveTab('practice');
    resetPracticeProgress(q.suggestedSeconds);
  };

  const handleSave = async () => {
    const rubricCheckedCount = Object.values(checkedRubric).filter(Boolean).length;
    const record: WarmUpRecord = {
      promptId: activePromptId,
      promptText: activePromptText,
      durationSeconds: Math.max(1, Math.round(elapsedSeconds || durationSeconds)),
      clarityRating,
      practiceStats:
        draftText.trim().length > 0 || activeRubric.length > 0
          ? {
              wordCount: clarityResult.wordCount,
              paceLabel: clarityResult.paceLabel,
              fillerTotal: clarityResult.fillerTotal,
              starCount: isStarExpected ? clarityResult.starCount : undefined,
              rubricChecked: activeRubric.length > 0 ? rubricCheckedCount : undefined,
              rubricTotal: activeRubric.length > 0 ? activeRubric.length : undefined,
            }
          : undefined,
      completedAt: new Date().toISOString(),
    };

    await saveWarmUpRecord(record, scenario);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-accent-pear-soft">
            Camera-free rehearsal
          </span>
          <h2 id="practice-studio-heading" tabIndex={-1} className="mt-1 text-2xl font-semibold tracking-tight text-white">
            Practice Studio
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Browse curated questions, time spoken answers, and inspect draft structure
            locally — no recording, mic, or cloud AI.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setOverlay('none')}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-slate-800"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          Close
        </button>
      </div>

      {/* Mode tabs + privacy badge */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-slate-800 bg-slate-900/60 p-1">
          <button
            type="button"
            onClick={() => setActiveTab('practice')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              activeTab === 'practice'
                ? 'bg-accent-pear text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            Timed practice
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('library')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              activeTab === 'library'
                ? 'bg-accent-pear text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            Question library
          </button>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-700/70 bg-slate-900/50 px-3 py-1.5 text-[11px] text-slate-300">
          <MicOff className="h-3.5 w-3.5 shrink-0 text-accent-moss-soft" aria-hidden="true" />
          <span>Camera &amp; mic off · Zero audio/transcript uploads</span>
        </div>
      </div>

      {activeTab === 'library' ? (
        <div className="space-y-4">
          {/* Search + categories */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-[220px] flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                aria-hidden="true"
              />
              <input
                type="text"
                value={libraryQuery}
                onChange={(e) => setLibraryQuery(e.target.value)}
                placeholder="Search scenario questions…"
                className="w-full rounded-xl border border-slate-700/80 bg-slate-950/60 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-accent-pear focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <select className="mh-choice" aria-label="Difficulty" value={difficulty} onChange={e => setDifficulty(e.target.value)}>
                {["All levels", "Foundational", "Core", "Deep dive"].map(level => <option key={level}>{level}</option>)}
              </select>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setLibraryCategory(cat)}
                  className={`rounded-full border px-3 py-1 text-[11px] font-medium transition ${
                    libraryCategory === cat
                      ? 'border-accent-pear bg-accent-pear/20 text-white'
                      : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:text-white'
                  }`}
                >
                  {cat === 'ALL' ? 'All questions' : cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {filteredQuestions.map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => handlePickLibraryQuestion(q)}
                className="glass-card flex flex-col justify-between rounded-2xl p-4 text-left transition hover:border-accent-pear/55"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <span className="rounded-full bg-accent-pear/20 px-2 py-0.5 font-medium text-accent-pear-soft">
                      {q.categoryLabel}
                    </span>
                    <span className="rounded-full border border-slate-700 px-2 py-0.5 text-slate-400">
                      {q.difficulty} · {q.suggestedSeconds}s
                    </span>
                  </div>
                  <p className="text-sm font-semibold leading-snug text-white">
                    &ldquo;{q.prompt}&rdquo;
                  </p>
                </div>

                <p className="mt-3 text-[11px] text-slate-400">
                  {q.structureHint.join(' → ')}
                </p>
              </button>
            ))}
          </div>

          {filteredQuestions.length === 0 && (
            <div className="glass-card rounded-2xl p-8 text-center text-xs text-slate-400">
              No questions matched your filter. Try clearing the search box.
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Scenario switcher when launched standalone */}
          {!attachedToSession && (
            <div className="flex flex-wrap items-center gap-2">
              {SCENARIOS.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => handleSelectScenario(sc.id)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                    scenario === sc.id
                      ? 'border-accent-pear bg-accent-pear/20 text-white'
                      : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {sc.shortLabel}
                </button>
              ))}
            </div>
          )}

          {/* Prompt + timer card */}
          <div className="glass-card grid gap-6 rounded-3xl p-6 lg:grid-cols-12">
            <div className="flex flex-col justify-between space-y-5 lg:col-span-7">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-accent-pear/20 px-2.5 py-0.5 text-[11px] font-medium text-accent-pear-soft">
                    {getScenarioDefinition(scenario).label} · {activePromptCategory}
                    {selectedLibraryQuestion ? ` · ${selectedLibraryQuestion.difficulty}` : ''}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setUseCustom((v) => !v)}
                      className="text-xs font-medium text-slate-400 underline-offset-2 hover:text-white hover:underline"
                    >
                      {useCustom ? 'Use curated prompt' : 'Write my own'}
                    </button>

                    {!useCustom && prompts.length > 1 && (
                      <button
                        type="button"
                        onClick={handleShufflePrompt}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900/70 px-2.5 py-1 text-xs text-slate-200 hover:border-slate-500"
                      >
                        <Shuffle className="h-3 w-3" aria-hidden="true" />
                        Next
                      </button>
                    )}
                  </div>
                </div>

                {useCustom ? (
                  <textarea
                    rows={3}
                    value={customPrompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    placeholder="Type a question or opening line you want to practice out loud…"
                    className="w-full rounded-xl border border-slate-700/80 bg-slate-950/60 p-3 text-sm text-white placeholder-slate-500 focus:border-accent-pear focus:outline-none"
                  />
                ) : (
                  <p className="text-xl font-semibold leading-snug text-white">
                    &ldquo;{activePromptText}&rdquo;
                  </p>
                )}
              </div>

              {activeHints.length > 0 && (
                <div className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/45 p-3.5">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    Structure checkpoints
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-200">
                    {activeHints.map((hint, idx, arr) => (
                      <React.Fragment key={hint}>
                        <span className="rounded-lg bg-slate-800/80 px-2.5 py-1">
                          {hint}
                        </span>
                        {idx < arr.length - 1 && (
                          <span className="text-slate-600" aria-hidden="true">
                            →
                          </span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              )}

              {/* Duration selector */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-400">Target timer:</span>
                {DURATION_OPTIONS.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    disabled={isRunning}
                    onClick={() => {
                      setDurationSeconds(sec);
                      setElapsedSeconds(0);
                      setIsDone(false);
                    }}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium tabular-nums transition disabled:opacity-50 ${
                      durationSeconds === sec
                        ? 'border-accent-moss/50 bg-accent-moss/20 text-accent-moss-soft'
                        : 'border-slate-800 bg-slate-900/50 text-slate-400 hover:text-white'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>

            {/* Countdown controls */}
            <div className="flex flex-col items-center justify-center gap-4 border-t border-slate-800 pt-5 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
              <CircularTimer
                elapsedSeconds={elapsedSeconds}
                totalSeconds={durationSeconds}
                label={isDone ? 'complete' : isRunning ? 'speaking' : 'ready'}
                size={152}
              />

              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (isDone) {
                      setElapsedSeconds(0);
                      setIsDone(false);
                    }
                    setIsRunning((r) => !r);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-accent-pear px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-pear-soft hover:text-slate-950"
                >
                  {isRunning ? (
                    <>
                      <Pause className="h-4 w-4" aria-hidden="true" />
                      Pause
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" aria-hidden="true" />
                      {elapsedSeconds > 0 && !isDone ? 'Resume' : 'Start timer'}
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsRunning(false);
                    setIsDone(false);
                    setElapsedSeconds(0);
                  }}
                  aria-label="Reset timer"
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2.5 text-xs font-medium text-slate-300 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset
                </button>
              </div>
              <p className="text-[11px] text-slate-500">Tip: press Space to start/pause</p>
            </div>
          </div>

          {/* Rubric checklist when practicing a question from the library */}
          {activeRubric.length > 0 && (
            <div className="glass-card space-y-3 rounded-2xl p-5">
              <h3 className="text-sm font-semibold text-white">
                Self-review checklist
              </h3>
              <div className="grid gap-2 sm:grid-cols-3">
                {activeRubric.map((item, idx) => {
                  const checked = Boolean(checkedRubric[idx]);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() =>
                        setCheckedRubric((prev) => ({ ...prev, [idx]: !prev[idx] }))
                      }
                      aria-pressed={checked}
                      className={`flex items-start gap-2 rounded-xl border p-3 text-left text-xs transition ${
                        checked
                          ? 'border-accent-moss/50 bg-accent-moss/15 text-white'
                          : 'border-slate-800 bg-slate-950/40 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                          checked
                            ? 'border-accent-moss bg-accent-moss text-slate-950'
                            : 'border-slate-600'
                        }`}
                      >
                        {checked && <Check className="h-3 w-3" aria-hidden="true" />}
                      </span>
                      <span>{item}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Optional Local Structure & Clarity Feedback (Zero AI / Zero Mic / Zero Cloud) */}
          <div className="glass-card overflow-hidden rounded-2xl">
            <button
              type="button"
              onClick={() => setShowClarityTool((v) => !v)}
              aria-expanded={showClarityTool}
              className="flex w-full items-center justify-between px-5 py-3.5 text-left"
            >
              <span className="flex items-center gap-2 text-sm font-semibold text-white">
                <FileText className="h-4 w-4 text-accent-pear-soft" aria-hidden="true" />
                Optional draft structure &amp; clarity check (100% local)
              </span>
              {showClarityTool ? (
                <ChevronUp className="h-4 w-4 text-slate-400" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4 text-slate-400" aria-hidden="true" />
              )}
            </button>

            {showClarityTool && (
              <div className="space-y-4 border-t border-slate-800/80 p-5">
                <p className="text-xs text-slate-400">
                  Type bullet notes or a draft answer to estimate speaking time, spot
                  filler phrases and review structure locally in memory. Your draft text is{' '}
                  <strong>not saved</strong> when you exit.
                </p>

                <textarea
                  rows={4}
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  placeholder="Optional: draft your key points here (e.g., When I led our redesign project, our goal was... As a result, we reduced...)"
                  className="w-full rounded-xl border border-slate-700/80 bg-slate-950/60 p-3 text-xs leading-relaxed text-white placeholder-slate-500 focus:border-accent-pear focus:outline-none"
                />

                {draftText.trim().length > 0 && (
                  <div className="space-y-3">
                    <div className="grid gap-2.5 text-xs sm:grid-cols-4">
                      <div className="rounded-xl border border-slate-800 bg-slate-950/45 p-3">
                        <span className="text-slate-400">Est. speaking time</span>
                        <p className="mt-1 text-lg font-semibold text-white tabular-nums">
                          ~{clarityResult.estimatedSpeakingSeconds}s
                        </p>
                        <p className="text-[10px] text-slate-500">
                          {clarityResult.wordCount} words @ 135 wpm
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-800 bg-slate-950/45 p-3">
                        <span className="text-slate-400">Pacing vs {durationSeconds}s</span>
                        <p className="mt-1 text-xs font-semibold text-accent-moss-soft">
                          {clarityResult.paceLabel}
                        </p>
                        <p className="text-[10px] text-slate-500">
                          Avg {clarityResult.avgWordsPerSentence} words/sentence
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-800 bg-slate-950/45 p-3">
                        <span className="text-slate-400">Filler phrases</span>
                        <p className="mt-1 text-lg font-semibold text-white tabular-nums">
                          {clarityResult.fillerTotal}
                        </p>
                        <p className="truncate text-[10px] text-slate-500">
                          {clarityResult.fillerHits.length > 0
                            ? clarityResult.fillerHits
                                .map((h) => `${h.phrase} (${h.count})`)
                                .join(', ')
                            : 'None spotted'}
                        </p>
                      </div>

                      <div className="rounded-xl border border-slate-800 bg-slate-950/45 p-3">
                        <span className="text-slate-400">STAR cues</span>
                        <p className="mt-1 text-lg font-semibold text-accent-pear-soft tabular-nums">
                          {clarityResult.starCount} / 4
                        </p>
                        <p className="text-[10px] text-slate-500">
                          Keyword hints only
                        </p>
                      </div>
                    </div>

                    {isStarExpected && (
                      <div className="flex flex-wrap gap-2 text-[11px]">
                        {clarityResult.starChecks.map((item) => (
                          <span
                            key={item.key}
                            className={`rounded-full border px-2.5 py-0.5 ${
                              item.detected
                                ? 'border-accent-moss/45 bg-accent-moss/15 text-accent-moss-soft'
                                : 'border-slate-800 bg-slate-900/50 text-slate-500'
                            }`}
                          >
                            {item.detected ? '✓ ' : '○ '}
                            {item.label}
                          </span>
                        ))}
                      </div>
                    )}

                    <ul className="space-y-1.5 text-xs text-slate-300">
                      {clarityResult.suggestions.map((tip, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span
                            className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-pear-soft"
                            aria-hidden="true"
                          />
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Optional self-reflection */}
          <div className="glass-card space-y-3 rounded-2xl p-5">
            <div>
              <h3 className="text-sm font-semibold text-white">
                Optional self-check: how clear did that feel?
              </h3>
              <p className="mt-0.5 text-xs text-slate-400">
                Self-reported only — stored locally with your session history if you save.
              </p>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {[1, 2, 3, 4, 5].map((rating) => (
                <button
                  key={rating}
                  type="button"
                  onClick={() =>
                    setClarityRating(rating === clarityRating ? undefined : rating)
                  }
                  aria-pressed={clarityRating === rating}
                  className={`rounded-xl border px-2 py-2.5 text-center transition ${
                    clarityRating === rating
                      ? 'border-accent-moss bg-accent-moss/20 text-white'
                      : 'border-slate-700/70 bg-slate-900/45 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <span className="block text-lg font-semibold tabular-nums">
                    {rating}
                  </span>
                  <span className="block text-[10px] leading-tight text-slate-400">
                    {CLARITY_LABELS[rating]}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setOverlay('none')}
              className="rounded-xl border border-slate-700/70 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800/60"
            >
              Skip / return
            </button>

            <button
              type="button"
              onClick={() => void handleSave()}
              className="inline-flex items-center gap-2 rounded-xl border border-accent-moss/50 bg-accent-moss/20 px-6 py-2.5 text-sm font-semibold text-accent-moss-soft transition hover:bg-accent-moss hover:text-slate-950"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              {attachedToSession ? 'Save warm-up to session' : 'Save practice to history'}
            </button>
          </div>
        </>
      )}
    </div>
  );
};
