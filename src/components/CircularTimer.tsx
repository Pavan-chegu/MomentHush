import React from 'react';
import { formatSeconds } from '@/utils/format';

interface CircularTimerProps {
  elapsedSeconds: number;
  totalSeconds: number;
  label?: string;
  size?: number;
  reducedMotion?: boolean;
}

export const CircularTimer: React.FC<CircularTimerProps> = ({
  elapsedSeconds,
  totalSeconds,
  label = 'remaining',
  size = 148,
  reducedMotion = false,
}) => {
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(1, Math.max(0, totalSeconds > 0 ? elapsedSeconds / totalSeconds : 0));
  const strokeDashoffset = circumference * (1 - progress);
  const remaining = Math.max(0, totalSeconds - elapsedSeconds);

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(148, 163, 184, 0.16)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#readyroomTimerGrad)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className={reducedMotion ? undefined : 'motion-safe:transition-[stroke-dashoffset] motion-safe:duration-300 motion-safe:ease-linear'}
        />
        <defs>
          <linearGradient id="readyroomTimerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8B7CF6" />
            <stop offset="100%" stopColor="#63C7A9" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-3xl font-semibold tracking-tight text-white tabular-nums">
          {formatSeconds(remaining)}
        </span>
        <span className="mt-0.5 text-[11px] uppercase tracking-wider text-slate-400">
          {label}
        </span>
      </div>
    </div>
  );
};
