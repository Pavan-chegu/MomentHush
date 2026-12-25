import React from 'react';
import { FLOW_STEPS, getFlowStepIndex } from '@/services/session/session-manager';
import type { SessionState } from '@/types/session';

interface ProgressIndicatorProps {
  sessionState: SessionState;
  timerOnly?: boolean;
}

export const ProgressIndicator: React.FC<ProgressIndicatorProps> = ({ sessionState, timerOnly }) => {
  const step = getFlowStepIndex(sessionState);
  const labels = timerOnly ? ['Moment', 'Camera choice', 'Prepare', 'Reflect', 'Summary'] : FLOW_STEPS;
  const currentStep = timerOnly && step >= 4 ? step - 1 : step;
  if (currentStep === 0) return null;

  return (
    <nav aria-label="Session progress" className="mx-auto w-full max-w-4xl">
      <ol className="flex items-center justify-between gap-2">
        {labels.map((label, idx) => {
          const stepNumber = idx + 1;
          const isCompleted = stepNumber < currentStep;
          const isCurrent = stepNumber === currentStep;
          return (
            <li key={label} className="flex flex-1 items-center gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold transition ${
                    isCompleted
                      ? 'bg-accent-moss/25 text-accent-moss-soft border border-accent-moss/50'
                      : isCurrent
                      ? 'bg-accent-pear text-white shadow-sm shadow-accent-pear/40'
                      : 'bg-slate-800/80 text-slate-400 border border-slate-700/70'
                  }`}
                  aria-label={label}
                  aria-current={isCurrent ? 'step' : undefined}
                >
                  {stepNumber}
                </span>
                <span
                  className={`hidden whitespace-nowrap text-xs md:inline ${
                    isCurrent
                      ? 'font-semibold text-white'
                      : isCompleted
                      ? 'text-slate-300'
                      : 'text-slate-500'
                  }`}
                >
                  {label}
                </span>
              </div>
              {idx < labels.length - 1 && (
                <div
                  className={`h-px flex-1 transition ${
                    isCompleted ? 'bg-accent-moss/45' : 'bg-slate-800'
                  }`}
                  aria-hidden="true"
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};
