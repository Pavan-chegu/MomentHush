import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Terminal } from 'lucide-react';
import { useSessionStore } from '@/store/session-store';
import { getErrorCodeLabel } from '@/utils/constants';

/**
 * Compact collapsible panel exposing real live SmartSpectra SDK state
 * for debugging and transparent challenge demonstrations.
 */
export const DiagnosticsDrawer: React.FC = () => {
  const [open, setOpen] = useState(false);
  const live = useSessionStore((s) => s.live);
  const sdkConfig = useSessionStore((s) => s.sdkConfig);
  const cameraActive = useSessionStore((s) => s.cameraActive);

  const lastUpdatedText = live.lastUpdatedAt
    ? new Date(live.lastUpdatedAt).toLocaleTimeString()
    : 'Waiting…';

  return (
    <div className="glass-card rounded-2xl overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between px-4 py-2.5 text-left text-xs font-medium text-slate-300 transition hover:text-white"
      >
        <span className="inline-flex items-center gap-2">
          <Terminal className="h-3.5 w-3.5 text-accent-pear-soft" aria-hidden="true" />
          Live SDK diagnostics
          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400 tabular-nums">
            {live.sampleCount} packets
          </span>
        </span>
        {open ? (
          <ChevronUp className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
        )}
      </button>

      {open && (
        <div className="grid gap-2.5 border-t border-slate-800/80 bg-slate-950/45 p-4 text-[11px] sm:grid-cols-3 lg:grid-cols-6">
          <div>
            <span className="text-slate-500">SDK Version</span>
            <p className="mt-0.5 font-mono text-slate-200">{sdkConfig.sdkVersion}</p>
          </div>
          <div>
            <span className="text-slate-500">Processing</span>
            <p className="mt-0.5 font-mono text-slate-200">
              {live.processingStatus} ({live.processingLabel})
            </p>
          </div>
          <div>
            <span className="text-slate-500">Validation Code</span>
            <p className="mt-0.5 font-mono text-slate-200">{live.validationCode}</p>
          </div>
          <div>
            <span className="text-slate-500">Waveform Points</span>
            <p className="mt-0.5 font-mono text-slate-200 tabular-nums">
              {live.waveform.length}
            </p>
          </div>
          <div>
            <span className="text-slate-500">Last Packet</span>
            <p className="mt-0.5 font-mono text-slate-200 tabular-nums">
              {lastUpdatedText}
            </p>
          </div>
          <div>
            <span className="text-slate-500">Telemetry / Camera</span>
            <p className="mt-0.5 font-mono text-slate-200">
              {String(sdkConfig.enableTelemetry)} / {cameraActive ? 'on' : 'off'}
            </p>
          </div>
          {live.lastError && (
            <div className="rounded-lg border border-rose-500/35 bg-rose-950/40 px-3 py-2 font-mono text-rose-200 sm:col-span-3 lg:col-span-6">
              Last error: {getErrorCodeLabel(live.lastError.code)} ({live.lastError.code}) —{' '}
              {live.lastError.message} (retryable={String(live.lastError.retryable)})
            </div>
          )}
        </div>
      )}
    </div>
  );
};
