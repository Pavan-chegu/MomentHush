import { MIRROR_TIMEOUT_MS, readBreathMirror } from '@/services/smartspectra/breath-mirror';
import { isCaptureClear } from '@/services/smartspectra/signal-quality';
import type { LiveMetricsState } from '@/types/metrics';

export function liveReading(live: LiveMetricsState, now: number) {
  if (live.lastError || !isCaptureClear(live.processingStatus, live.validationCode)
    || live.lastTraceAt === undefined || now - live.lastTraceAt >= MIRROR_TIMEOUT_MS) return;
  return readBreathMirror(live.waveform);
}

export function gardenIncrement(wasTracking: boolean, tracking: boolean, stepMs: number) {
  return wasTracking && tracking ? Math.min(250, Math.max(0, stepMs)) : 0;
}

export function Garden({ milliseconds, timed }: { milliseconds: number; timed: boolean }) {
  const seconds = Math.floor(milliseconds / 1000);
  const leaves = Math.floor(seconds / 10);
  return <section aria-label="Breath Garden" className="mh-garden rounded-xl border border-slate-700 p-4">
    <h3 className="font-semibold text-white">Breath Garden</h3>
    <p className="mt-1 text-xs text-slate-300">{timed ? 'Timer-only practice' : 'Time with a stable breathing trace'} · {seconds}s · {leaves} {leaves === 1 ? 'leaf' : 'leaves'}</p>
    <div className="mt-3 flex min-h-9 flex-wrap items-end gap-1" aria-hidden="true">
      {Array.from({ length: leaves }, (_, i) => <span key={i} className="mh-leaf" style={{ rotate: i % 2 ? '20deg' : '-16deg' }} />)}
    </div>
  </section>;
}
