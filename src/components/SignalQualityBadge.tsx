import React from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  Square,
} from 'lucide-react';
import type { SignalQuality } from '@/types/metrics';
import { describeSignalQuality } from '@/services/smartspectra/signal-quality';

interface SignalQualityBadgeProps {
  state: SignalQuality;
  labelOverride?: string;
  compact?: boolean;
}

export const SignalQualityBadge: React.FC<SignalQualityBadgeProps> = ({
  state,
  labelOverride,
  compact = false,
}) => {
  const desc = describeSignalQuality(state);

  const toneClasses: Record<typeof desc.tone, string> = {
    neutral: 'bg-slate-800/80 text-slate-200 border-slate-700/80',
    good: 'bg-emerald-950/60 text-emerald-200 border-emerald-500/40',
    warn: 'bg-amber-950/60 text-amber-200 border-amber-500/40',
    error: 'bg-rose-950/60 text-rose-200 border-rose-500/40',
  };

  const Icon = (() => {
    switch (state) {
      case 'INITIALIZING':
        return Loader2;
      case 'WAITING_FOR_SIGNAL':
        return Clock;
      case 'AVAILABLE':
        return CheckCircle2;
      case 'LOW_QUALITY':
        return AlertTriangle;
      case 'UNAVAILABLE':
        return AlertTriangle;
      case 'STOPPED':
      default:
        return Square;
    }
  })();

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${toneClasses[desc.tone]} ${
        compact ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-xs'
      }`}
      role="status"
      aria-live="polite"
    >
      <Icon
        className={`h-3.5 w-3.5 shrink-0 ${state === 'INITIALIZING' ? 'animate-spin' : ''}`}
        aria-hidden="true"
      />
      <span>{labelOverride ?? desc.label}</span>
    </span>
  );
};

interface QualityRowProps {
  icon?: React.ReactNode;
  label: string;
  value: string;
}

export const StatusInlineNote: React.FC<QualityRowProps> = ({ icon, label, value }) => (
  <div className="flex items-center gap-2 text-xs text-slate-300">
    {icon ?? <Activity className="h-3.5 w-3.5 text-accent-pear-soft" aria-hidden="true" />}
    <span className="text-slate-400">{label}:</span>
    <span className="font-medium text-slate-100">{value}</span>
  </div>
);
