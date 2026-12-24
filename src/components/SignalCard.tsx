import React from 'react';
import type { SignalQuality } from '@/types/metrics';
import { SignalQualityBadge } from './SignalQualityBadge';

interface SignalCardProps {
  title: string;
  unit: string;
  icon: React.ReactNode;
  value?: number;
  secondaryText?: string;
  quality: SignalQuality;
  windowSeconds: number;
  elapsedSeconds?: number;
  /** Optional raw SDK confidence index (never displayed as medical accuracy %) */
  confidence?: number;
  subtitle?: string;
}

export const SignalCard: React.FC<SignalCardProps> = ({
  title,
  unit,
  icon,
  value,
  secondaryText,
  quality,
  windowSeconds,
  elapsedSeconds = 0,
  confidence,
  subtitle,
}) => {
  const showNumeric = quality === 'AVAILABLE' && value !== undefined && Number.isFinite(value);
  const progressPct = Math.min(100, Math.round((elapsedSeconds / windowSeconds) * 100));

  const waitLabel = (() => {
    if (quality === 'INITIALIZING') return 'Measuring…';
    if (quality === 'WAITING_FOR_SIGNAL') return 'Waiting…';
    if (quality === 'LOW_QUALITY') return 'Adjust view';
    if (quality === 'UNAVAILABLE') return 'Unavailable';
    if (quality === 'STOPPED') return '—';
    return 'Waiting…';
  })();

  return (
    <div className="glass-card flex flex-col justify-between rounded-2xl p-4 transition">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 text-slate-200">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-800/80 text-accent-pear-soft">
            {icon}
          </span>
          <div>
            <h3 className="text-sm font-semibold text-slate-100">{title}</h3>
            <p className="text-[11px] text-slate-400">
              {subtitle ?? `Window: ~${windowSeconds}s`}
            </p>
          </div>
        </div>
        <SignalQualityBadge state={quality} compact />
      </div>

      <div className="my-4">
        {showNumeric ? (
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-semibold tracking-tight text-white tabular-nums">
              {value}
            </span>
            <span className="text-sm font-medium text-slate-400">{unit}</span>
          </div>
        ) : (
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-medium tracking-tight text-slate-400">
              {waitLabel}
            </span>
          </div>
        )}
        {secondaryText && (
          <p className="mt-1 text-xs text-slate-400">{secondaryText}</p>
        )}
      </div>

      <div className="space-y-1.5">
        {!showNumeric && (quality === 'INITIALIZING' || quality === 'WAITING_FOR_SIGNAL') && (
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-accent-pear to-accent-moss transition-all duration-500"
              style={{ width: `${Math.max(6, progressPct)}%` }}
            />
          </div>
        )}
        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span>
            {showNumeric
              ? 'Stable reading'
              : elapsedSeconds < windowSeconds
              ? `Collecting window (${Math.min(Math.floor(elapsedSeconds), windowSeconds)}/${windowSeconds}s)`
              : 'Waiting for stable SDK reading'}
          </span>
          {showNumeric && confidence !== undefined && (
            <span title="SDK signal stability index, not a medical accuracy percentage">
              Signal index: {Math.round(confidence)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
