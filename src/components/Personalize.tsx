import { useEffect, useRef, useState } from 'react';
import { guides, trackNames, blankContext, type Context } from '@/services/practice';
import { useSessionStore } from '@/store/session-store';
import type { PreparationScenario } from '@/types/session';

export function Personalize({ scenario, onDone }: { scenario: PreparationScenario; onDone: () => void }) {
  const context = useSessionStore(s => s.context);
  const [step, setStep] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, [step]);
  const guide = guides[scenario];
  const questions: [keyof Context, string, string[]][] = [
    ['track', guide.ask, trackNames(scenario)],
    ['detail', guide.detail, guide.choices],
    ['goal', guide.goal, guide.goals],
    ['topic', guide.topic, []],
  ];
  const [key, title, choices] = questions[step];
  function update(value: string) {
    useSessionStore.setState({ context: { ...context, [key]: value } });
  }
  function next() {
    if (step === questions.length - 1) onDone();
    else setStep(step + 1);
  }
  return <div className="space-y-4">
    <div key={key} className="screen-enter space-y-3">
      <h3 ref={heading} tabIndex={-1} className="text-xl font-semibold text-white" aria-live="polite">{title}</h3>
      {choices.length ? <div className="flex flex-wrap gap-2">
        {choices.map(choice => <button type="button" key={choice} className="mh-choice"
          aria-pressed={context[key] === choice} onClick={() => update(context[key] === choice ? '' : choice)}>{choice}</button>)}
      </div> : <input className="mh-input" aria-label={title} value={context.topic} maxLength={120}
        placeholder="Optional · only used in this session" onChange={event => update(event.target.value)} />}
    </div>
    <div className="flex flex-wrap items-center gap-3">
      {step > 0 && <button className="mh-choice" onClick={() => setStep(step - 1)}>Previous</button>}
      <button className="welcome-primary" onClick={next}>{step === 3 ? 'Done' : 'Next'}</button>
      <button className="text-sm text-slate-300 underline" onClick={() => {
        useSessionStore.setState({ context: blankContext });
        onDone();
      }}>Skip personalization</button>
    </div>
  </div>;
}
