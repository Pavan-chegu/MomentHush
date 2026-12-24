import React from 'react';
import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Waves } from 'lucide-react';
import type { WaveformPoint } from '@/types/metrics';

interface SignalWaveformProps {
  points: WaveformPoint[];
  chestStable: boolean;
  abdomenStable: boolean;
  height?: number;
}

/**
 * Displays live breathing waveform derived strictly from SmartSpectra SDK output
 * (upperTrace / lowerTrace). Never renders a synthetic or decorative fake wave.
 */
export const SignalWaveform: React.FC<SignalWaveformProps> = ({
  points,
  chestStable,
  abdomenStable,
  height = 170,
}) => {
  const hasRealData = points.some(
    (p) => typeof p.chest === 'number' || typeof p.abdomen === 'number'
  );

  return (
    <div className="glass-card rounded-2xl p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent-moss/15 text-accent-moss-soft">
            <Waves className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-slate-100">
              Live breathing signal (SmartSpectra)
            </h3>
            <p className="text-[11px] text-slate-400">
              Real SDK trace — separate from the visual breathing guide
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 text-[11px] text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-accent-moss" aria-hidden="true" />
            Chest {hasRealData ? (chestStable ? '(stable)' : '(stabilizing)') : ''}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-accent-pear-soft" aria-hidden="true" />
            Abdomen {hasRealData ? (abdomenStable ? '(stable)' : '(stabilizing)') : ''}
          </span>
        </div>
      </div>

      {!hasRealData ? (
        <div
          className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-700/80 bg-slate-950/40 px-4 text-center"
          style={{ height }}
        >
          <p className="text-sm font-medium text-slate-300">
            Waiting for a fresh waveform…
          </p>
          <p className="mt-1 max-w-sm text-xs text-slate-400">
            SmartSpectra typically needs ~30 seconds of steady, quiet capture with your upper chest visible before populating breathing traces.
          </p>
        </div>
      ) : (
        <div style={{ height }} className="w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={points} margin={{ top: 8, right: 8, left: -24, bottom: 0 }}>
              <XAxis dataKey="t" type="number" domain={['dataMin', 'dataMax']} hide />
              <YAxis hide domain={['auto', 'auto']} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  border: '1px solid rgba(148,163,184,0.2)',
                  borderRadius: '0.75rem',
                  fontSize: '12px',
                  color: '#e2e8f0',
                }}
                labelFormatter={(val) => `${Number(val).toFixed(1)}s`}
              />
              <Line
                type="linear"
                dataKey="chest"
                name="Chest trace"
                stroke="#63C7A9"
                strokeWidth={2.2}
                dot={false}
                isAnimationActive={false}
                connectNulls
              />
              <Line
                type="linear"
                dataKey="abdomen"
                name="Abdomen trace"
                stroke="#A99DF9"
                strokeWidth={1.8}
                dot={false}
                isAnimationActive={false}
                connectNulls
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
