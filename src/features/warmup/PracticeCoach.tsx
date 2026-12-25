import { useEffect, useRef, useState } from 'react';
import { CircularTimer } from '@/components/CircularTimer';
import { Companion } from '@/components/Companion';
import { Personalize } from '@/components/Personalize';
import { Garden } from '@/features/breathing/Garden';
import { useSessionStore } from '@/store/session-store';
import { blankContext, guides, libraryFor, personalize, rounds, sequenceFor } from '@/services/practice';
import { analyzeAnswerClarity } from '@/services/interview/clarity-feedback';
import { SCENARIOS, getScenarioDefinition } from '@/utils/constants';
import { downloadTextFile } from '@/utils/export';
import type { PreparationScenario } from '@/types/session';

export function PracticeCoach() {
  const { currentSession, standaloneScenario, context, settings, gardenMs, setOverlay } = useSessionStore();
  const scenario = currentSession?.scenario ?? standaloneScenario;
  const guide = guides[scenario];
  const [round, setRound] = useState(0);
  const [alternative, setAlternative] = useState(0);
  const [editing, setEditing] = useState(false);
  const [finished, setFinished] = useState(false);
  const [card, setCard] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [copyStatus, setCopyStatus] = useState('');
  const [focus, setFocus] = useState('');
  const [mode, setMode] = useState(scenario === 'DIFFICULT_CONVERSATION' || context.track === 'Written exam' ? 'think' : 'speak');
  const [elapsed, setElapsed] = useState(0);
  const [deadline, setDeadline] = useState<number>();
  const [breathing, setBreathing] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const preferred = sequenceFor(scenario, context)[round];
  const options = [preferred, ...libraryFor(scenario).filter(q => q.stage === round && q.id !== preferred.id)];
  const prompt = options[alternative % options.length];
  const fields = scenario === 'EXAM' && context.track === 'Written exam' ? ['Key ideas', 'Answer outline', 'Time reminder'] : guide.fields;
  const duration = prompt.suggestedSeconds;
  const draft = drafts[prompt.id] ?? '';
  const draftStats = analyzeAnswerClarity(draft, duration, prompt.isStarExpected);

  useEffect(() => {
    if (!editing) heading.current?.focus();
  }, [round, card, editing, alternative]);

  useEffect(() => {
    if (deadline === undefined) return;
    const interval = window.setInterval(() => {
      const left = Math.max(0, deadline - performance.now());
      setElapsed(duration - left / 1000);
      if (left === 0) {
        setDeadline(undefined);
        setFinished(true);
      }
    }, 100);
    return () => window.clearInterval(interval);
  }, [deadline, duration]);

  function reset() {
    setElapsed(0);
    setDeadline(undefined);
    setFinished(false);
    setFocus('');
  }

  function changeScenario(value: PreparationScenario) {
    useSessionStore.setState({ standaloneScenario: value, context: blankContext });
    setRound(0);
    setAlternative(0);
    setNotes({});
    setDrafts({});
    setMode(value === 'DIFFICULT_CONVERSATION' ? 'think' : 'speak');
    reset();
  }

  function next() {
    const nextRound = round + 1;
    const preferredNext = sequenceFor(scenario, context)[nextRound];
    const keywords: Record<string, RegExp> = {
      Concise: /short|half|first|sentence/i,
      Contribution: /personal|you choose|you make/i,
      Example: /example|demonstrat|evidence/i,
    };
    const search = keywords[focus];
    const alternatives = libraryFor(scenario).filter(q => q.stage === nextRound && q.id !== preferredNext.id);
    const match = search ? alternatives.findIndex(q => search.test(q.prompt)) : -1;
    setAlternative(match + 1);
    setRound(nextRound);
    reset();
  }

  const cardText = [getScenarioDefinition(scenario).label, context.topic.trim(),
    ...fields.flatMap(field => notes[field]?.trim() ? [field + '\n' + notes[field].trim()] : [])].filter(Boolean).join('\n\n');

  return <div className="mx-auto max-w-3xl space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="mh-title text-white">{card ? 'My Moment Card' : 'Practice a question'}</h2>
      <button className="mh-choice" onClick={() => setOverlay('none')}>{currentSession ? 'Back to summary' : 'Back to welcome'}</button>
    </div>
    {card ? <section className="glass-card space-y-4 rounded-2xl p-5">
      <h3 ref={heading} tabIndex={-1} className="text-lg font-semibold text-white">{getScenarioDefinition(scenario).label}</h3>
      {context.topic.trim() && <p className="break-words text-sm text-slate-300">{context.topic.trim()}</p>}
      <Companion pose="happy">You’ve practised your next step. Write down what you want to carry with you.</Companion>
      {currentSession && <Garden milliseconds={gardenMs} timed={currentSession.mode === 'TIMER_ONLY'} />}
      {fields.map((field, i) => <label key={field} className="block text-sm text-slate-200">
        {field}
        <textarea rows={2} maxLength={500} className="mh-input mt-1" value={notes[field] ?? ''}
          onChange={event => setNotes({ ...notes, [field]: event.target.value })} />
        {prompt.structureHint[i] && <button type="button" className="mt-1 block text-xs underline"
          onClick={() => setNotes({ ...notes, [field]: 'Remember to cover ' + prompt.structureHint[i].toLowerCase() + '.' })}>
          Use reminder about {prompt.structureHint[i].toLowerCase()}
        </button>}
      </label>)}
      <div className="flex flex-wrap gap-2">
        <button className="mh-choice" onClick={async () => {
          try {
            await navigator.clipboard.writeText(cardText);
            setCopyStatus('Copied.');
          } catch {
            setCopyStatus('Clipboard unavailable. Download the card to keep it.');
          }
        }}>Copy my takeaway</button>
        <button className="mh-choice" onClick={() => downloadTextFile('moment-card.txt', cardText, 'text/plain;charset=utf-8')}>Download my card</button>
        <button className="mh-choice" onClick={() => { reset(); setRound(0); setAlternative(0); setCard(false); }}>Practice once more</button>
        <button className="welcome-primary" onClick={() => {
          useSessionStore.setState({ context: blankContext });
          setOverlay('none');
        }}>Finish</button>
      </div>
      <p role="status" className="text-sm text-slate-300">{copyStatus}</p>
    </section> : <>
      {!currentSession && <label className="block text-sm text-white">
        Scenario
        <select className="mh-input mt-1" value={scenario} onChange={event => changeScenario(event.target.value as PreparationScenario)}>
          {SCENARIOS.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
      </label>}
      {editing ? <section className="glass-card space-y-4 rounded-2xl p-5"><Companion>{guide.cue}</Companion>
        <Personalize scenario={scenario} onDone={() => {
          if (useSessionStore.getState().context.track === 'Written exam') setMode('think');
          setRound(0);
          setAlternative(0);
          reset();
          setEditing(false);
        }} />
      </section> : <section className="glass-card space-y-4 rounded-2xl p-5">
        <Companion pose={breathing ? 'resting' : 'studying'}>
          {[context.track, context.detail, context.goal].filter(Boolean).join(' · ') || guide.cue}
        </Companion>
        <ol aria-label="Practice rounds" className="flex flex-wrap gap-4 text-sm text-slate-300">
          {rounds.map((label, i) => <li key={label} aria-current={round === i ? 'step' : undefined}
            className={round === i ? 'font-semibold text-accent-moss-soft' : ''}>{label}</li>)}
        </ol>
        <h3 ref={heading} tabIndex={-1} id="practice-question" className="mh-title text-white">{personalize(prompt.prompt, context)}</h3>
        <details><summary className="cursor-pointer text-sm text-slate-200">Show structure hint</summary>
          <p className="mt-2 text-sm text-slate-300">{prompt.structureHint.join(' → ')}</p>
        </details>
        <p className="text-xs text-slate-300">Camera and microphone are off.</p>
        <div className="flex flex-wrap gap-2">
          {[['speak', 'Speak aloud'], ['write', 'Write key points'], ['think', 'Think it through']].map(([value, label]) =>
            <button className="mh-choice" key={value} aria-pressed={mode === value} onClick={() => {
              setMode(value);
              setDeadline(undefined);
            }}>{label}</button>
          )}
          <button className="mh-choice" onClick={() => { setDeadline(undefined); setEditing(true); }}>Edit practice context</button>
        </div>
        {mode === 'write' && <div className="space-y-2">
          <textarea aria-label="Practice notes" className="mh-input" rows={4} value={draft} onChange={e => setDrafts({ ...drafts, [prompt.id]: e.target.value })} />
          {draft.trim() && <p className="text-xs text-slate-300">{draftStats.wordCount} words · about {draftStats.estimatedSpeakingSeconds}s · {draftStats.fillerTotal} filler phrases · {draftStats.avgWordsPerSentence.toFixed(0)} words per sentence</p>}
        </div>}
        {scenario === 'DIFFICULT_CONVERSATION' && <button className="mh-choice" aria-expanded={breathing} onClick={() => {
          setDeadline(undefined);
          setBreathing(!breathing);
        }}>{breathing ? 'Return to question' : 'Pause and breathe'}</button>}
        {breathing ? <p role="status" className="text-slate-200">Let your next breath come naturally. Take as long as you need.</p> : <>
          <p role="status" className="sr-only">{finished ? 'Answer complete.' : deadline !== undefined ? 'Timer running.' : elapsed ? 'Timer paused.' : 'Ready.'}</p>
          {finished ? <div className="space-y-3">
            <fieldset className="space-y-1"><legend className="mb-2 text-white">Review your answer</legend>
              {prompt.rubricChecks.map(check => <label className="block text-sm text-slate-200" key={prompt.id + check}><input type="checkbox" className="mr-2" />{check}</label>)}
            </fieldset>
            {round < 2 && <label className="block text-sm text-white">What would you like to work on?
              <select className="mh-input mt-1" value={focus} onChange={e => setFocus(e.target.value)}>
                <option value="">Stay with my scenario</option><option value="Concise">Make it more concise</option>
                <option value="Contribution">Explain my contribution</option><option value="Example">Add an example</option>
              </select>
            </label>}
            <div className="flex flex-wrap gap-2">
              <button className="mh-choice" onClick={reset}>Try again</button>
              {round < 2 && <button className="welcome-primary" onClick={next}>{round === 0 ? 'Continue to follow-up' : 'Try a challenge'}</button>}
              <button className="mh-choice" onClick={() => setCard(true)}>Finish practice</button>
            </div>
          </div> : <div className="flex flex-wrap items-center gap-3">
            {mode === 'speak' && <>
              <CircularTimer elapsedSeconds={elapsed} totalSeconds={duration} size={100} reducedMotion={settings.reducedMotion} />
              <button className="welcome-primary" onClick={() => {
                if (deadline !== undefined) {
                  setElapsed(Math.max(0, Math.min(duration, duration - (deadline - performance.now()) / 1000)));
                  setDeadline(undefined);
                } else setDeadline(performance.now() + (duration - elapsed) * 1000);
              }}>{deadline !== undefined ? 'Pause' : elapsed > 0 ? 'Resume' : 'Start ' + duration + ' seconds'}</button>
            </>}
            <button className="mh-choice" onClick={() => { setDeadline(undefined); setFinished(true); }}>Finish answer</button>
            <button className="mh-choice" onClick={reset}>Restart</button>
            <button className="mh-choice" onClick={() => { reset(); setAlternative(alternative + 1); }}>Different question</button>
            <button className="mh-choice" onClick={() => { setDeadline(undefined); setCard(true); }}>Finish practice</button>
          </div>}
        </>}
      </section>}
      <button className="mh-choice" onClick={() => setOverlay('warmup')}>Open Practice Studio</button>
    </>}
  </div>;
}
