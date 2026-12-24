import React from 'react';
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

export const ScenarioScreen: React.FC = () => {
  const currentSession = useSessionStore((s) => s.currentSession);
  const selectScenario = useSessionStore((s) => s.selectScenario);
  const proceedToConsent = useSessionStore((s) => s.proceedToConsent);
  const goBack = useSessionStore((s) => s.goBack);
  const settings = useSessionStore((s) => s.settings);
  const updateSettings = useSessionStore((s) => s.updateSettings);

  const selected = currentSession?.scenario ?? 'INTERVIEW';

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-white">
          What moment are you preparing for?
        </h2>
        <p className="mt-1.5 text-sm text-slate-400">
          Your selection personalizes the session prompts. Physiological measurement stays
          identical across all moments.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {SCENARIOS.map((item) => {
          const Icon = SCENARIO_ICONS[item.id];
          const isSelected = selected === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => selectScenario(item.id)}
              aria-pressed={isSelected}
              className={`glass-card flex items-start gap-3.5 rounded-2xl p-4 text-left transition ${
                isSelected
                  ? 'border-accent-pear bg-accent-pear/15 ring-1 ring-accent-pear/50'
                  : 'hover:border-slate-500/60 hover:bg-slate-800/45'
              } ${item.id === 'OTHER' ? 'sm:col-span-2' : ''}`}
            >
              <span
                className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition ${
                  isSelected
                    ? 'bg-accent-pear text-white'
                    : 'bg-slate-800/80 text-slate-300'
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-white">{item.label}</span>
                  {item.id === 'INTERVIEW' && (
                    <span className="rounded-full bg-accent-moss/15 px-2 py-0.5 text-[10px] font-medium text-accent-moss-soft">
                      Primary focus
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  {item.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {selected === 'OTHER' && (
        <div className="glass-card rounded-2xl p-4">
          <label
            htmlFor="custom-scenario"
            className="block text-xs font-medium text-slate-300"
          >
            Optional label for this moment
          </label>
          <input
            id="custom-scenario"
            type="text"
            value={settings.customScenarioLabel}
            onChange={(e) => updateSettings({ customScenarioLabel: e.target.value })}
            placeholder="e.g., Viva exam, demo day, audition"
            className="mt-2 w-full rounded-xl border border-slate-700/80 bg-slate-950/60 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-accent-pear"
          />
        </div>
      )}

      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={() => void goBack()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/70 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800/60 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back
        </button>

        <button
          type="button"
          onClick={proceedToConsent}
          className="inline-flex items-center gap-2 rounded-xl bg-accent-pear px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-pear-soft hover:text-slate-950"
        >
          Continue
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
