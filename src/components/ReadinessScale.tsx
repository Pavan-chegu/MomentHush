import React from 'react';
import { READINESS_LABELS } from '@/utils/constants';

interface ReadinessScaleProps {
  value?: number;
  onChange: (rating: number) => void;
  title?: string;
  subtitle?: string;
}

export const ReadinessScale: React.FC<ReadinessScaleProps> = ({
  value,
  onChange,
  title = 'How prepared do you feel right now?',
  subtitle = 'This is your own subjective self-assessment. It is never calculated from physiological signals.',
}) => {
  const options = [1, 2, 3, 4, 5];

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-semibold text-white">{title}</h3>
        <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
      </div>

      <div
        className="grid grid-cols-5 gap-2.5"
        role="radiogroup"
        aria-label={title}
      >
        {options.map((rating) => {
          const selected = value === rating;
          return (
            <button
              key={rating}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onChange(rating)}
              className={`flex flex-col items-center justify-center rounded-xl border px-2 py-3 text-center transition ${
                selected
                  ? 'border-accent-pear bg-accent-pear/20 text-white shadow-sm shadow-accent-pear/30'
                  : 'border-slate-700/70 bg-slate-900/50 text-slate-300 hover:border-slate-500 hover:bg-slate-800/70'
              }`}
            >
              <span className="text-xl font-semibold tabular-nums">{rating}</span>
              <span className="mt-1 text-[10px] leading-tight text-slate-400">
                {READINESS_LABELS[rating]}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
