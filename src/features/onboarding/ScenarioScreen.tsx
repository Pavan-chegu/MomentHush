import React, { useState } from 'react';
import { Companion } from '@/components/Companion';
import { Personalize } from '@/components/Personalize';
import { guides, plans, type Plan } from '@/services/practice';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Compass,
  GraduationCap,
  MessageSquare,
  Presentation,
  Users,
} from 'lucide-react';
import { SCENARIOS } from '@/utils/constants';
import { useSessionStore } from '@/store/session-store';
import type { PreparationScenario } from '@/types/session';

const SCENARIO_ICONS: Record<PreparationScenario, React.ElementType> = {
  INTERVIEW: Briefcase,
  PRESENTATION: Presentation,
  IMPORTANT_MEETING: Users,
  DIFFICULT_CONVERSATION: MessageSquare,
  EXAM: GraduationCap,
  OTHER: Compass,
};


export function ScenarioScreen() {
  const [step, setStep] = useState<'moment' | 'context' | 'overview'>('moment');
  const store = useSessionStore();
  const { currentSession, context, plan, planningPreview, cameraActive, breathPreview } = store;
  const selected = currentSession?.scenario ?? 'INTERVIEW';
  const scenario = SCENARIOS.find(item => item.id === selected)!;

  function back() {
    if (step === 'overview') setStep('context');
    else if (step === 'context') setStep('moment');
    else if (planningPreview) useSessionStore.setState({ planningPreview: false });
    else void store.goBack();
  }

  function begin() {
    if (plan !== 'Custom') store.selectExercise('GUIDED_SLOW', plans[plan].exercise);
    if (planningPreview) void store.startResetFromPreview();
    else store.proceedToConsent();
  }

  return <div className="mx-auto max-w-3xl space-y-5">
    <h2 tabIndex={-1} className="mh-title text-white">
      {step === 'moment' ? 'What are you getting ready for?' : step === 'context' ? scenario.label : 'Your preparation plan'}
    </h2>
    <Companion>{step === 'moment' ? 'Choose a moment to prepare for.' : guides[selected].cue}</Companion>
    {planningPreview && <p role="status" className="text-sm text-slate-300">
      {breathPreview === 'expired' ? 'Preview ended. Camera off.' : cameraActive ? 'Camera preview is active while you choose.' : 'Camera off.'}
    </p>}
    {step === 'moment' && <>
      <div className="grid gap-3 sm:grid-cols-2">
        {SCENARIOS.map(item => {
          const Icon = SCENARIO_ICONS[item.id];
          return <button key={item.id} className="mh-choice flex items-center gap-3 text-left" aria-pressed={selected === item.id}
            onClick={() => store.selectScenario(item.id)}>
            <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span><strong className="block">{item.label}</strong><span className="text-xs">{item.description}</span></span>
          </button>;
        })}
      </div>
      <button className="welcome-primary" onClick={() => setStep('context')}>Continue <ArrowRight size={16} /></button>
    </>}
    {step === 'context' && <Personalize scenario={selected} onDone={() => setStep('overview')} />}
    {step === 'overview' && <section className="glass-card space-y-4 rounded-2xl p-5">
      <h3 className="font-semibold text-white">{scenario.label}</h3>
      <p className="text-sm text-slate-300">
        {[context.topic, context.track, context.detail, context.goal].filter(Boolean).join(' · ') || scenario.description}
      </p>
      <p className="text-sm text-slate-300">Settle in → Reflect → Rehearse your opening</p>
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-white">How much time do you have?</legend>
        <div className="flex flex-wrap gap-2">
          {(['1 min', '3 min', '5 min', '10 min', 'Custom'] as const).map(choice =>
            <button className="mh-choice" key={choice} aria-pressed={choice === plan}
              onClick={() => {
                if (choice === '1 min') {
                  void store.cancelSession().then(() => {
                    useSessionStore.setState({ context, standaloneScenario: selected, overlay: 'coach' });
                  });
                } else useSessionStore.setState({ plan: choice as Plan });
              }}>{choice}</button>
          )}
        </div>
      </fieldset>
      <p className="text-xs text-slate-300">One minute opens a practice question. Camera setup, reflection and optional rounds can add time.</p>
      <button className="welcome-primary" disabled={planningPreview && store.cameraBusy} onClick={begin}>Start reset</button>
    </section>}
    <button className="mh-choice inline-flex items-center gap-2" onClick={back}><ArrowLeft size={16} /> Back</button>
  </div>;
}
